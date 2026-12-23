import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import type { Params } from 'core';

/** Square region of (bias, weight) space shown on screen, in normalized units. */
export type Domain = {
	center: Params;
	half: number;
	jMin: number;
	jMax: number;
};

type CostFn = (p: Params) => number;

const SIZE = 5; // half width of the surface in world units
const HEIGHT = 3.2; // world height of jMax
const GRID = 140; // surface resolution
const LEVELS = 14; // contour lines
const MAX_TRAIL = 20_000;

// low cost -> high cost
const RAMP = ['#0b3d5c', '#127a8a', '#3fb58f', '#c9d66b', '#f2a65a', '#e0605e'].map(
	(c) => new THREE.Color(c)
);

function rampColor(t: number, out: THREE.Color): THREE.Color {
	const s = Math.min(Math.max(t, 0), 1) * (RAMP.length - 1);
	const i = Math.min(Math.floor(s), RAMP.length - 2);
	return out.copy(RAMP[i]).lerp(RAMP[i + 1], s - i);
}

export class CostScene {
	onPick: ((p: Params) => void) | null = null;
	onFrame: (() => void) | null = null;

	private renderer: THREE.WebGLRenderer;
	private labels: CSS2DRenderer;
	private scene = new THREE.Scene();
	private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
	private controls: OrbitControls;
	private surface: THREE.Mesh;
	private ball: THREE.Mesh;
	private start: THREE.Mesh;
	private trail: THREE.Line;
	private shadow: THREE.Line;
	private arrow: THREE.ArrowHelper;
	private resizeObserver: ResizeObserver;
	private frame = 0;
	private down: { x: number; y: number } | null = null;

	constructor(
		private container: HTMLElement,
		private cost: CostFn,
		private domain: Domain
	) {
		this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		container.appendChild(this.renderer.domElement);

		this.labels = new CSS2DRenderer();
		this.labels.domElement.className = 'scene-labels';
		container.appendChild(this.labels.domElement);

		this.camera.position.set(11, 10, 15);
		this.controls = new OrbitControls(this.camera, this.renderer.domElement);
		this.controls.target.set(0, 0.8, 0);
		this.controls.enableDamping = true;
		this.controls.maxPolarAngle = Math.PI * 0.49;
		this.controls.minDistance = 4;
		this.controls.maxDistance = 40;

		this.scene.add(new THREE.HemisphereLight('#dfe8ff', '#1a1f2a', 1.6));
		const sun = new THREE.DirectionalLight('#ffffff', 1.4);
		sun.position.set(4, 10, 6);
		this.scene.add(sun);

		this.surface = this.buildSurface();
		this.scene.add(this.surface);
		this.scene.add(this.buildContours());
		this.scene.add(this.buildAxes());

		const lineMat = (color: string, opacity = 1) =>
			new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
		const trailGeom = () =>
			new THREE.BufferGeometry().setAttribute(
				'position',
				new THREE.BufferAttribute(new Float32Array(MAX_TRAIL * 3), 3)
			);
		this.trail = new THREE.Line(trailGeom(), lineMat('#ffe08a'));
		this.shadow = new THREE.Line(trailGeom(), lineMat('#ffe08a', 0.45));
		this.trail.frustumCulled = this.shadow.frustumCulled = false;
		this.scene.add(this.trail, this.shadow);

		this.ball = new THREE.Mesh(
			new THREE.SphereGeometry(0.13, 32, 16),
			new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd166', emissiveIntensity: 0.6 })
		);
		this.start = new THREE.Mesh(
			new THREE.SphereGeometry(0.07, 16, 8),
			new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 })
		);
		this.arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, '#ff8fa3', 0.22, 0.14);
		this.scene.add(this.ball, this.start, this.arrow);

		const el = this.renderer.domElement;
		el.addEventListener('pointerdown', this.handleDown);
		el.addEventListener('pointerup', this.handleUp);

		this.resizeObserver = new ResizeObserver(() => this.resize());
		this.resizeObserver.observe(container);
		this.resize();
		this.loop();
	}

	/** Normalized (bias, weight) -> world x/z. Three.js is y-up, so cost is y. */
	private toWorld(p: Params, j = this.cost(p)): THREE.Vector3 {
		const { center, half, jMax } = this.domain;
		return new THREE.Vector3(
			((p.bias - center.bias) / half) * SIZE,
			(j / jMax) * HEIGHT,
			(-(p.weight - center.weight) / half) * SIZE
		);
	}

	private fromWorld(v: THREE.Vector3): Params {
		const { center, half } = this.domain;
		return {
			bias: center.bias + (v.x / SIZE) * half,
			weight: center.weight - (v.z / SIZE) * half
		};
	}

	private buildSurface(): THREE.Mesh {
		const geom = new THREE.PlaneGeometry(SIZE * 2, SIZE * 2, GRID, GRID);
		geom.rotateX(-Math.PI / 2);
		const pos = geom.attributes.position as THREE.BufferAttribute;
		const colors = new Float32Array(pos.count * 3);
		const v = new THREE.Vector3();
		const c = new THREE.Color();
		const { jMin, jMax } = this.domain;
		for (let i = 0; i < pos.count; i++) {
			v.fromBufferAttribute(pos, i);
			const j = this.cost(this.fromWorld(v));
			pos.setY(i, (j / jMax) * HEIGHT);
			rampColor(Math.sqrt((j - jMin) / (jMax - jMin)), c).toArray(colors, i * 3);
		}
		geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		geom.computeVertexNormals();

		const mesh = new THREE.Mesh(
			geom,
			new THREE.MeshStandardMaterial({
				vertexColors: true,
				side: THREE.DoubleSide,
				roughness: 0.65,
				metalness: 0.05,
				transparent: true,
				opacity: 0.92
			})
		);
		const wire = new THREE.Mesh(
			geom,
			new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.04 })
		);
		mesh.add(wire);
		return mesh;
	}

	/** Marching squares on the floor: level sets of J are ellipses, the bowl seen from above. */
	private buildContours(): THREE.LineSegments {
		const n = GRID;
		const values: number[] = [];
		for (let r = 0; r <= n; r++) {
			for (let col = 0; col <= n; col++) {
				const x = -SIZE + (col / n) * SIZE * 2;
				const z = -SIZE + (r / n) * SIZE * 2;
				values.push(this.cost(this.fromWorld(new THREE.Vector3(x, 0, z))));
			}
		}
		const at = (r: number, col: number) => values[r * (n + 1) + col];
		const { jMin, jMax } = this.domain;
		const pts: number[] = [];
		const cell = (SIZE * 2) / n;
		for (let k = 1; k <= LEVELS; k++) {
			const level = jMin + (k / (LEVELS + 1)) ** 2 * (jMax - jMin);
			for (let r = 0; r < n; r++) {
				for (let col = 0; col < n; col++) {
					const corners = [
						[col, r, at(r, col)],
						[col + 1, r, at(r, col + 1)],
						[col + 1, r + 1, at(r + 1, col + 1)],
						[col, r + 1, at(r + 1, col)]
					];
					const cross: number[][] = [];
					for (let e = 0; e < 4; e++) {
						const [x0, z0, a] = corners[e];
						const [x1, z1, b] = corners[(e + 1) % 4];
						if (a < level !== b < level) {
							const t = (level - a) / (b - a);
							cross.push([-SIZE + (x0 + (x1 - x0) * t) * cell, -SIZE + (z0 + (z1 - z0) * t) * cell]);
						}
					}
					for (let i = 0; i + 1 < cross.length; i += 2) {
						pts.push(cross[i][0], 0, cross[i][1], cross[i + 1][0], 0, cross[i + 1][1]);
					}
				}
			}
		}
		const geom = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
		return new THREE.LineSegments(
			geom,
			new THREE.LineBasicMaterial({ color: '#6b8cae', transparent: true, opacity: 0.45 })
		);
	}

	private buildAxes(): THREE.Group {
		const group = new THREE.Group();
		const mat = new THREE.LineBasicMaterial({ color: '#5b6573' });
		const line = (a: THREE.Vector3, b: THREE.Vector3) =>
			new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat);
		const label = (text: string, p: THREE.Vector3, cls = '') => {
			const div = document.createElement('div');
			div.className = `axis-label ${cls}`;
			div.textContent = text;
			const obj = new CSS2DObject(div);
			obj.position.copy(p);
			return obj;
		};
		const edge = SIZE + 0.15;
		group.add(
			line(new THREE.Vector3(-SIZE, 0, edge), new THREE.Vector3(SIZE, 0, edge)),
			line(new THREE.Vector3(-edge, 0, SIZE), new THREE.Vector3(-edge, 0, -SIZE)),
			line(new THREE.Vector3(-edge, 0, edge), new THREE.Vector3(-edge, HEIGHT, edge)),
			label('bias (θ₀) →', new THREE.Vector3(0, 0, edge + 0.55)),
			label('weight (θ₁) →', new THREE.Vector3(-edge - 0.6, 0, 0)),
			label('J', new THREE.Vector3(-edge, HEIGHT + 0.3, edge), 'axis-j')
		);
		return group;
	}

	/** Draws the descent path; the ball sits on the last point. */
	setPath(path: Params[], costs: number[], grad: Params | null): void {
		const n = Math.min(path.length, MAX_TRAIL);
		const offset = path.length - n;
		const trail = this.trail.geometry.attributes.position as THREE.BufferAttribute;
		const shadow = this.shadow.geometry.attributes.position as THREE.BufferAttribute;
		// A diverging run shoots off to infinity; draw it only until it leaves the view.
		const inView = (v: THREE.Vector3) =>
			Math.abs(v.x) <= SIZE * 1.5 && Math.abs(v.z) <= SIZE * 1.5 && v.y <= HEIGHT * 2;
		let drawn = 0;
		let head = this.toWorld(path[offset], costs[offset]);
		for (let i = 0; i < n; i++) {
			const v = this.toWorld(path[offset + i], costs[offset + i]);
			trail.setXYZ(i, v.x, v.y + 0.02, v.z);
			shadow.setXYZ(i, v.x, 0.005, v.z);
			drawn = i + 1;
			if (!inView(v)) break;
			head = v;
		}
		trail.needsUpdate = shadow.needsUpdate = true;
		this.trail.geometry.setDrawRange(0, drawn);
		this.shadow.geometry.setDrawRange(0, drawn);

		const escaped = drawn < n || !inView(this.toWorld(path[path.length - 1], costs[costs.length - 1]));
		this.ball.visible = !escaped;
		this.ball.position.copy(head).setY(head.y + 0.1);
		this.start.position.copy(this.toWorld(path[0], costs[0]));

		const g = grad ? new THREE.Vector3(-grad.bias, 0, grad.weight) : null; // descent direction, weight axis is -z
		this.arrow.visible = !escaped && !!g && g.lengthSq() > 0;
		if (g && this.arrow.visible) {
			this.arrow.position.copy(this.ball.position);
			this.arrow.setDirection(g.normalize());
		}
	}

	private handleDown = (e: PointerEvent) => {
		this.down = { x: e.clientX, y: e.clientY };
	};

	/** A click (not a drag) on the surface picks a new starting point. */
	private handleUp = (e: PointerEvent) => {
		if (!this.down || Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 4) return;
		this.down = null;
		const rect = this.renderer.domElement.getBoundingClientRect();
		const ndc = new THREE.Vector2(
			((e.clientX - rect.left) / rect.width) * 2 - 1,
			-((e.clientY - rect.top) / rect.height) * 2 + 1
		);
		const ray = new THREE.Raycaster();
		ray.setFromCamera(ndc, this.camera);
		const [hit] = ray.intersectObject(this.surface, false);
		if (hit) this.onPick?.(this.fromWorld(hit.point));
	};

	private resize(): void {
		const { clientWidth: w, clientHeight: h } = this.container;
		if (w === 0 || h === 0) return;
		this.renderer.setSize(w, h);
		this.labels.setSize(w, h);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
	}

	private loop = () => {
		this.frame = requestAnimationFrame(this.loop);
		this.onFrame?.();
		this.controls.update();
		this.renderer.render(this.scene, this.camera);
		this.labels.render(this.scene, this.camera);
	};

	dispose(): void {
		cancelAnimationFrame(this.frame);
		this.resizeObserver.disconnect();
		this.controls.dispose();
		this.renderer.dispose();
		this.renderer.domElement.remove();
		this.labels.domElement.remove();
	}
}
