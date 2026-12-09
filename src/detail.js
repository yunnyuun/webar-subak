
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './detail.css'
import { collections } from './data/collections.js'

// ======================================
// MENGAMBIL DATA KOLEKSI
// ======================================

const params = new URLSearchParams(window.location.search)
const collectionId = Number(params.get('id'))

const item = collections.find(
  collection => collection.id === collectionId
)

const app = document.querySelector('#detail-app')

// ======================================
// CEK DATA KOLEKSI
// ======================================

if (!item) {
  app.innerHTML = `
    <main class="detail-error">
      <h2>Koleksi tidak ditemukan</h2>
      <a href="/#koleksi">Kembali ke koleksi</a>
    </main>
  `
} else {

// ======================================
// TAMPILAN HALAMAN DETAIL
// ======================================

app.innerHTML = `

<header class="detail-header">

  <a href="/#koleksi" class="back-link">
    ← Kembali ke Koleksi
  </a>

  <div class="detail-brand">
    <img src="/images/logo-museum-subak.png"
      alt="Logo Museum Subak">
    <div>
      <h2>MUSEUM SUBAK</h2>
      <span>Media Edukasi Pertanian Tradisional</span>
    </div>
  </div>

</header>

<main class="detail-page">

  <section class="detail-heading">
    <p class="eyebrow">KOLEKSI MUSEUM SUBAK</p>
    <span class="detail-category">${item.category}</span>
    <h1>${item.name}</h1>
    <p>
      Kenali lebih dekat koleksi alat pertanian
      tradisional melalui visualisasi tiga dimensi.
    </p>
  </section>

  <section class="detail-layout">

    <div class="model-section">

      <div class="model-heading">
        <h2>Visualisasi 3D</h2>
        <p>Geser objek untuk memutar dan gunakan scroll untuk memperbesar.</p>
      </div>

      <div id="model-viewer">
        <div id="model-loading">Memuat objek 3D...</div>
      </div>

      <p id="model-status"></p>

    </div>

    <div class="information-section">

      <p class="eyebrow">INFORMASI KOLEKSI</p>

      <div class="info-item">
        <h3>Nama Koleksi</h3>
        <p>${item.name}</p>
      </div>

      <div class="info-item">
        <h3>Bahan</h3>
        <p id="info-material">${item.material}</p>
      </div>

      <div class="info-item">
        <h3>Fungsi</h3>
        <p id="info-function">${item.function}</p>
      </div>

      <div class="info-item">
        <h3>Cara Penggunaan</h3>
        <p id="info-usage">${item.usage}</p>
      </div>

      <div class="language-section">
        <label for="language-select">Bahasa Penjelasan</label>

        <select id="language-select">
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
      </div>

      <button id="play-audio" class="audio-button">
        ▶ Dengarkan Penjelasan
      </button>

      <p id="audio-status">Audio belum diputar.</p>

      <button id="ar-button" class="ar-button">
        Lihat dalam Augmented Reality
      </button>

    </div>

  </section>

</main>

<footer class="detail-footer">
  <h3>MUSEUM MANDALA MATHIKA SUBAK</h3>
  <p>Media Edukasi Berbasis WebAR</p>
</footer>

`

// ======================================
// PREVIEW OBJEK 3D
// ======================================

const modelContainer = document.querySelector('#model-viewer')
const loadingText = document.querySelector('#model-loading')
const modelStatus = document.querySelector('#model-status')

let scene
let camera
let renderer
let controls
let animationFrame

if (!item.model) {

  loadingText.textContent = 'Model 3D belum tersedia.'
  modelStatus.textContent =
    'Visualisasi 3D untuk koleksi ini belum tersedia.'

} else {

  scene = new THREE.Scene()
  scene.background = new THREE.Color('#e8eee3')

  camera = new THREE.PerspectiveCamera(
    45,
    modelContainer.clientWidth / modelContainer.clientHeight,
    0.1,
    1000
  )

  camera.position.set(0, 1.5, 4)

  renderer = new THREE.WebGLRenderer({
    antialias: true
  })

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  )

  renderer.setSize(
    modelContainer.clientWidth,
    modelContainer.clientHeight
  )

  renderer.outputColorSpace = THREE.SRGBColorSpace

  modelContainer.appendChild(renderer.domElement)

  // Pencahayaan
  const ambientLight = new THREE.AmbientLight(
    0xffffff,
    2
  )

  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
  )

  directionalLight.position.set(3, 5, 4)
  scene.add(directionalLight)

  // Kontrol rotasi dan zoom
  controls = new OrbitControls(
    camera,
    renderer.domElement
  )

  controls.enableDamping = true
  controls.dampingFactor = 0.05

  // Memuat model GLB
  const loader = new GLTFLoader()

  loader.load(
    item.model,

    (gltf) => {

      const model = gltf.scene

      // Menyesuaikan ukuran dan posisi model
      const box = new THREE.Box3().setFromObject(model)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())

      const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
      )

      if (maxDimension > 0) {
        const scale = 2.5 / maxDimension
        model.scale.setScalar(scale)
      }

      model.position.sub(center.multiplyScalar(
        model.scale.x
      ))

      scene.add(model)

      loadingText.style.display = 'none'

      animate()
    },

    undefined,

    (error) => {
      console.error('Gagal memuat model:', error)

      loadingText.textContent =
        'Objek 3D gagal dimuat. Periksa file model.'
    }
  )

  // Animasi
  function animate() {
    animationFrame = requestAnimationFrame(animate)

    controls.update()
    renderer.render(scene, camera)
  }

  // Menyesuaikan ukuran layar
  window.addEventListener('resize', resizeModel)

  function resizeModel() {

    if (!renderer || !camera) return

    const width = modelContainer.clientWidth
    const height = modelContainer.clientHeight

    if (!width || !height) return

    camera.aspect = width / height
    camera.updateProjectionMatrix()

    renderer.setSize(width, height)
  }

}

// ======================================
// PILIHAN BAHASA DAN AUDIO
// ======================================

const languageSelect = document.querySelector('#language-select')
const playAudio = document.querySelector('#play-audio')
const audioStatus = document.querySelector('#audio-status')

let currentUtterance = null

const translations = {
  id: {
    material: item.material,
    function: item.function,
    usage: item.usage
  },

  en: {
    material: item.material,
    function: item.function,
    usage: item.usage
  }
}

languageSelect.addEventListener('change', () => {

  const language = languageSelect.value
  const info = translations[language]

  document.querySelector('#info-material').textContent =
    info.material

  document.querySelector('#info-function').textContent =
    info.function

  document.querySelector('#info-usage').textContent =
    info.usage

  speechSynthesis.cancel()

  audioStatus.textContent =
    language === 'id'
      ? 'Bahasa Indonesia dipilih.'
      : 'English selected.'

})

playAudio.addEventListener('click', () => {

  const language = languageSelect.value

  const text = language === 'id'
    ? `${item.name}. Bahan: ${item.material}. Fungsi: ${item.function}. Cara penggunaan: ${item.usage}.`
    : `${item.name}. Material: ${item.material}. Function: ${item.function}. How to use: ${item.usage}.`

  speechSynthesis.cancel()

  currentUtterance = new SpeechSynthesisUtterance(text)

  currentUtterance.lang =
    language === 'id' ? 'id-ID' : 'en-US'

  currentUtterance.rate = 0.9

  currentUtterance.onstart = () => {
    audioStatus.textContent = 'Penjelasan sedang diputar...'
  }

  currentUtterance.onend = () => {
    audioStatus.textContent = 'Penjelasan selesai.'
  }

  currentUtterance.onerror = () => {
    audioStatus.textContent = 'Audio tidak dapat diputar.'
  }

  speechSynthesis.speak(currentUtterance)

})

// ======================================
// MENUJU AR
// ======================================

const arButton = document.querySelector('#ar-button')

arButton.addEventListener('click', () => {

  if (!item.model) {
    alert('Model 3D untuk koleksi ini belum tersedia.')
    return
  }

  window.location.href =
    `/ar.html?model=${encodeURIComponent(item.model)}&id=${item.id}`

})

// ======================================
// MEMBERSIHKAN ANIMASI
// ======================================

window.addEventListener('beforeunload', () => {

  speechSynthesis.cancel()

  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
  }

  if (renderer) {
    renderer.dispose()
  }

})

}
