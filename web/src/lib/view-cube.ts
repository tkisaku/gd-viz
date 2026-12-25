import * as THREE from 'three';

/** Named camera directions; see CostScene.setView. */
export type View = '3d' | 'b' | 'w' | 'top';

const SIZE = 96; // css px
// BoxGeometry face order: +x, -x, +y, -y, +z, -z. Looking at ±x shows the weight axis, ±z the bias axis.
const FACES: { label: string; view: View }[] = [
	{ label: 'w', view: 'w' },
	{ label: 'w', view: 'w' },
	{ label: '上', view: 'top' },
	{ label: '下', view: 'top' },
	{ label: 'b', view: 'b' },
	{ label: 'b', view: 'b' }
];

function faceTexture(label: string): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext('2d')!;
	ctx.fillStyle = '#1d2430';
	ctx.fillRect(0, 0, 128, 128);
	ctx.strokeStyle = '#3a4554';
	ctx.lineWidth = 6;
	ctx.strokeRect(3, 3, 122, 122);
	ctx.fillStyle = '#e6ebf2';
	ctx.font = '600 56px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillText(label, 64, 68);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

/** Small cube in the corner that mirrors the main camera; clicking a face snaps the view to it. */
export class ViewCube {
	private renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
	private scene = new THREE.Scene();
	private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
	private cube: THREE.Mesh;

	constructor(
		container: HTMLElement,
		private onPick: (view: View) => void
	) {
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.renderer.setSize(SIZE, SIZE);
		Object.assign(this.renderer.domElement.style, {
			position: 'absolute',
			top: '8px',
			right: '8px',
			cursor: 'pointer',
			zIndex: '2'
		});
		container.appendChild(this.renderer.domElement);

		const materials = FACES.map((f) => new THREE.MeshBasicMaterial({ map: faceTexture(f.label) }));
		this.cube = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), materials);
		this.scene.add(this.cube);
		this.renderer.domElement.addEventListener('click', this.handleClick);
	}

	/** Point the cube camera the same way the main camera looks at its target. */
	sync(camera: THREE.Camera, target: THREE.Vector3): void {
		this.camera.position.copy(camera.position).sub(target).setLength(5);
		this.camera.up.copy(camera.up);
		this.camera.lookAt(0, 0, 0);
		this.renderer.render(this.scene, this.camera);
	}

	private handleClick = (e: MouseEvent) => {
		const rect = this.renderer.domElement.getBoundingClientRect();
		const ndc = new THREE.Vector2(
			((e.clientX - rect.left) / rect.width) * 2 - 1,
			-((e.clientY - rect.top) / rect.height) * 2 + 1
		);
		const ray = new THREE.Raycaster();
		ray.setFromCamera(ndc, this.camera);
		const [hit] = ray.intersectObject(this.cube, false);
		if (hit?.face) this.onPick(FACES[hit.face.materialIndex].view);
	};

	dispose(): void {
		this.renderer.domElement.removeEventListener('click', this.handleClick);
		this.renderer.dispose();
		this.renderer.domElement.remove();
	}
}
