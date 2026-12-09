
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './viewer.css'

// 1. Mengambil area tampilan 3D
const container = document.querySelector('#viewer-container')
const loading = document.querySelector('#loading')

// 2. Membuat scene
const scene = new THREE.Scene()
scene.background = new THREE.Color(0xf2f2ec)

// 3. Membuat kamera
const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  100
)

camera.position.set(0, 1.5, 4)

// 4. Membuat renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
})

renderer.setSize(container.clientWidth, container.clientHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.outputColorSpace = THREE.SRGBColorSpace

container.appendChild(renderer.domElement)

// 5. Membuat pencahayaan
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 2)
directionalLight.position.set(3, 5, 4)
scene.add(directionalLight)

// 6. Membuat kontrol sentuhan dan mouse
const controls = new OrbitControls(camera, renderer.domElement)

controls.enableDamping = true
controls.dampingFactor = 0.05

// Memutar objek dengan satu jari
controls.enableRotate = true

// Zoom menggunakan dua jari
controls.enableZoom = true

// Membatasi sudut pandang
controls.minDistance = 1
controls.maxDistance = 8
controls.maxPolarAngle = Math.PI

// 7. Memuat model 3D
const loader = new GLTFLoader()

loader.load(
  '/models/koleksi/ob-1.glb',

  (gltf) => {
    const model = gltf.scene

    // Menyesuaikan ukuran model
    const box = new THREE.Box3().setFromObject(model)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())

    const maxDimension = Math.max(size.x, size.y, size.z)

    if (maxDimension > 0) {
      const scale = 2 / maxDimension
      model.scale.setScalar(scale)
    }

    // Menempatkan objek di tengah
    model.position.sub(center.multiplyScalar(
      maxDimension > 0 ? 2 / maxDimension : 1
    ))

    scene.add(model)

    loading.style.display = 'none'
  },

  undefined,

  (error) => {
    console.error('Gagal memuat model:', error)
    loading.textContent = 'Model 3D gagal dimuat. Periksa file GLB.'
  }
)

// 8. Tombol reset
document.querySelector('#reset-view').addEventListener('click', () => {
  camera.position.set(0, 1.5, 4)
  controls.target.set(0, 0, 0)
  controls.update()
})

// 9. Menyesuaikan ukuran layar
window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight
  camera.updateProjectionMatrix()

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  )
})

// 10. Menjalankan animasi
function animate() {
  requestAnimationFrame(animate)

  controls.update()
  renderer.render(scene, camera)
}

animate()
