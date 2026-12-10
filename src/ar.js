
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './ar.css'
import { collections } from './data/collections.js'

// ======================================
// ELEMENT HTML
// ======================================

const video = document.querySelector('#camera-preview')
const container = document.querySelector('#ar-container')
const cameraMessage = document.querySelector('#camera-message')

const resetButton = document.querySelector('#reset-view')
const languageSelect = document.querySelector('#guide-language')

const playButton = document.querySelector('#play-audio')
const pauseButton = document.querySelector('#pause-audio')
const resumeButton = document.querySelector('#resume-audio')
const stopButton = document.querySelector('#stop-audio')

const audioStatus = document.querySelector('#audio-status')
const guideDescription = document.querySelector('#guide-description')
const guideCollectionName = document.querySelector('#guide-collection-name')
const sceneCollectionName = document.querySelector('#scene-collection-name')

// ======================================
// DATA KOLEKSI
// ======================================

const params = new URLSearchParams(window.location.search)

const collectionId = params.get('id')
const modelFromUrl = params.get('model')

const selectedCollection = collections.find(
  item => String(item.id) === String(collectionId)
) || collections[0]

const collectionModelPath =
  modelFromUrl ||
  selectedCollection?.model ||
  '/models/koleksi/ob-1.glb'

const avatarModelPath = '/models/avatar/avatar.glb'

// ======================================
// STATUS
// ======================================

let cameraStatus = 'Menyiapkan kamera...'
let modelStatus = 'Menyiapkan objek dan avatar...'

function updateCameraMessage() {
  if (!cameraMessage) return

  const messages = [cameraStatus, modelStatus]
    .filter(Boolean)

  cameraMessage.textContent = messages.join(' ')
}

// ======================================
// THREE.JS SCENE
// ======================================

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(
  45,
  1,
  0.1,
  100
)

camera.position.set(0, 0.9, 4.5)

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true
})

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 1.5)
)

renderer.setSize(
  container.clientWidth,
  container.clientHeight
)

renderer.setClearColor(0x000000, 0)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15

container.appendChild(renderer.domElement)

// ======================================
// ORBIT CONTROLS
// ======================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
)

controls.enableDamping = true
controls.dampingFactor = 0.06

controls.enablePan = false
controls.enableZoom = true
controls.enableRotate = true

controls.minDistance = 2.5
controls.maxDistance = 7

controls.target.set(0, 0.7, 0)
controls.update()

// ======================================
// PENCAHAYAAN
// ======================================

const hemisphereLight = new THREE.HemisphereLight(
  0xffffff,
  0x777777,
  2
)

scene.add(hemisphereLight)

const mainLight = new THREE.DirectionalLight(
  0xffffff,
  2.2
)

mainLight.position.set(2, 4, 5)
scene.add(mainLight)

const fillLight = new THREE.DirectionalLight(
  0xffe3ad,
  0.8
)

fillLight.position.set(-3, 2, -2)
scene.add(fillLight)

// ======================================
// GROUP DAN LOADER
// ======================================

const loader = new GLTFLoader()

const modelGroup = new THREE.Group()
scene.add(modelGroup)

let collectionModel = null
let avatarModel = null
let avatarMixer = null
let cameraStream = null

const clock = new THREE.Clock()

// ======================================
// PERSIAPAN MODEL 3D
// ======================================

function prepareModel(model, targetSize) {
  const box = new THREE.Box3().setFromObject(model)

  const size = new THREE.Vector3()
  const center = new THREE.Vector3()

  box.getSize(size)
  box.getCenter(center)

  const maxDimension = Math.max(
    size.x,
    size.y,
    size.z
  )

  if (!maxDimension) {
    throw new Error('Ukuran model tidak valid.')
  }

  const scale = targetSize / maxDimension

  model.scale.setScalar(scale)

  model.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  )

  return model
}

// ======================================
// MEMUAT OBJEK KOLEKSI
// ======================================

async function loadCollectionModel() {
  try {
    const gltf = await loader.loadAsync(
      collectionModelPath
    )

    collectionModel = prepareModel(
      gltf.scene,
      1.15
    )

    // Posisi koleksi di sebelah kiri
    collectionModel.position.x = -0.65
    collectionModel.position.z = 0

    modelGroup.add(collectionModel)

    console.log('Objek koleksi berhasil dimuat.')
    return true

  } catch (error) {
    console.error('Objek koleksi gagal dimuat:', error)
    return false
  }
}

// ======================================
// MEMUAT AVATAR VIRTUAL GUIDE
// ======================================

async function loadAvatarModel() {
  try {
    const gltf = await loader.loadAsync(
      avatarModelPath
    )

    avatarModel = prepareModel(
      gltf.scene,
      1.65
    )

    // Posisi avatar di sebelah kanan
    avatarModel.position.x = 0.75
    avatarModel.position.z = 0

    modelGroup.add(avatarModel)

    // Menjalankan animasi bawaan jika tersedia
    if (gltf.animations && gltf.animations.length > 0) {
      avatarMixer = new THREE.AnimationMixer(avatarModel)

      const action = avatarMixer.clipAction(
        gltf.animations[0]
      )

      action.play()

      console.log('Animasi avatar berhasil dijalankan.')
    } else {
      console.log('Avatar tidak memiliki animasi bawaan.')
    }

    console.log('Avatar berhasil dimuat.')
    return true

  } catch (error) {
    console.error('Avatar gagal dimuat:', error)
    return false
  }
}

// ======================================
// MEMUAT SEMUA MODEL
// ======================================

async function loadModels() {
  modelStatus = 'Memuat objek koleksi dan avatar...'
  updateCameraMessage()

  const [collectionLoaded, avatarLoaded] = await Promise.all([
    loadCollectionModel(),
    loadAvatarModel()
  ])

  if (collectionLoaded && avatarLoaded) {
    modelStatus = 'Objek koleksi dan Virtual Guide siap.'
  } else if (collectionLoaded) {
    modelStatus = 'Objek siap, tetapi avatar gagal dimuat.'
  } else if (avatarLoaded) {
    modelStatus = 'Avatar siap, tetapi objek koleksi gagal dimuat.'
  } else {
    modelStatus = 'Objek dan avatar gagal dimuat. Periksa file GLB.'
  }

  updateCameraMessage()
}

// ======================================
// KAMERA BELAKANG
// ======================================

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatus = 'Browser tidak mendukung akses kamera.'
    updateCameraMessage()
    return
  }

  try {
    cameraStatus = 'Meminta izin kamera...'
    updateCameraMessage()

    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    })

    video.srcObject = cameraStream
    await video.play()

    cameraStatus = 'Kamera aktif.'
    updateCameraMessage()

  } catch (error) {
    console.error('Kamera gagal diaktifkan:', error)

    if (error.name === 'NotAllowedError') {
      cameraStatus =
        'Izin kamera ditolak. Izinkan kamera melalui Chrome.'
    } else if (error.name === 'NotFoundError') {
      cameraStatus =
        'Kamera tidak ditemukan pada perangkat.'
    } else if (error.name === 'NotReadableError') {
      cameraStatus =
        'Kamera sedang digunakan aplikasi lain.'
    } else {
      cameraStatus =
        'Kamera gagal dibuka. Periksa izin dan koneksi HTTPS.'
    }

    updateCameraMessage()
  }
}

// ======================================
// INFORMASI DAN NARASI KOLEKSI
// ======================================

function getNarration() {
  if (!selectedCollection) {
    return 'Informasi koleksi belum tersedia.'
  }

  const language = languageSelect?.value || 'id-ID'
  const item = selectedCollection

  const name = language === 'en-US'
    ? (item.nameEn || item.name || 'Collection')
    : (item.name || 'Koleksi')

  const material = language === 'en-US'
    ? (item.materialEn || item.material || '-')
    : (item.material || '-')

  const functionText = language === 'en-US'
    ? (item.functionEn || item.function || '-')
    : (item.function || '-')

  const usage = language === 'en-US'
    ? (item.usageEn || item.usage || '-')
    : (item.usage || '-')

  if (language === 'en-US') {
    return `Hello and welcome to the Subak Museum.
    Today, we will learn about ${name}.
    This collection is made from ${material}.
    Its function is ${functionText}.
    It is used by ${usage}.
    Thank you for visiting the Subak Museum.`
  }

  return `Om Swastyastu. Selamat datang di Museum Subak.
  Mari kita mengenal koleksi ${name}.
  Koleksi ini terbuat dari ${material}.
  Fungsinya adalah ${functionText}.
  Cara penggunaannya yaitu ${usage}.
  Terima kasih telah mengunjungi Museum Subak.`
}

// ======================================
// MEMPERBARUI PANEL VIRTUAL GUIDE
// ======================================

function updateNarration() {
  if (!selectedCollection) {
    if (guideCollectionName) {
      guideCollectionName.textContent = 'Koleksi tidak ditemukan'
    }

    if (sceneCollectionName) {
      sceneCollectionName.textContent = 'Koleksi tidak ditemukan'
    }

    if (guideDescription) {
      guideDescription.textContent =
        'Informasi koleksi belum tersedia.'
    }

    return
  }

  const language = languageSelect?.value || 'id-ID'

  const collectionName = language === 'en-US'
    ? (selectedCollection.nameEn || selectedCollection.name)
    : selectedCollection.name

  if (guideCollectionName) {
    guideCollectionName.textContent = collectionName
  }

  if (sceneCollectionName) {
    sceneCollectionName.textContent = collectionName
  }

  if (guideDescription) {
    guideDescription.textContent = getNarration()
  }
}

// ======================================
// STATUS AUDIO
// ======================================

function setAudioStatus(message) {
  if (audioStatus) {
    audioStatus.textContent = message
  }
}

function resetAudioButtons() {
  if (pauseButton) pauseButton.disabled = true
  if (resumeButton) resumeButton.disabled = true
  if (stopButton) stopButton.disabled = true
}

// ======================================
// AUDIO NARASI
// ======================================

function playNarration() {
  if (!('speechSynthesis' in window)) {
    setAudioStatus('Browser tidak mendukung fitur suara.')
    return
  }

  if (!selectedCollection) {
    setAudioStatus('Informasi koleksi belum tersedia.')
    return
  }

  window.speechSynthesis.cancel()
  resetAudioButtons()

  const utterance = new SpeechSynthesisUtterance(
    getNarration()
  )

  utterance.lang = languageSelect?.value || 'id-ID'
  utterance.rate = 0.9
  utterance.pitch = 1

  utterance.onstart = () => {
    setAudioStatus('Pemandu virtual sedang menjelaskan...')

    if (pauseButton) pauseButton.disabled = false
    if (stopButton) stopButton.disabled = false
  }

  utterance.onend = () => {
    setAudioStatus('Penjelasan selesai.')
    resetAudioButtons()
  }

  utterance.onerror = () => {
    setAudioStatus('Audio tidak dapat diputar.')
    resetAudioButtons()
  }

  window.speechSynthesis.speak(utterance)
}

playButton?.addEventListener('click', playNarration)

// ======================================
// JEDA AUDIO
// ======================================

pauseButton?.addEventListener('click', () => {
  window.speechSynthesis.pause()

  pauseButton.disabled = true
  if (resumeButton) resumeButton.disabled = false

  setAudioStatus('Penjelasan dijeda.')
})

// ======================================
// LANJUTKAN AUDIO
// ======================================

resumeButton?.addEventListener('click', () => {
  window.speechSynthesis.resume()

  if (pauseButton) pauseButton.disabled = false
  resumeButton.disabled = true

  setAudioStatus('Penjelasan dilanjutkan.')
})

// ======================================
// HENTIKAN AUDIO
// ======================================

stopButton?.addEventListener('click', () => {
  window.speechSynthesis.cancel()

  resetAudioButtons()
  setAudioStatus('Penjelasan dihentikan.')
})

// ======================================
// PILIHAN BAHASA
// ======================================

languageSelect?.addEventListener('change', () => {
  window.speechSynthesis?.cancel()

  resetAudioButtons()
  updateNarration()

  setAudioStatus('Bahasa penjelasan telah diubah.')
})

// ======================================
// ATUR ULANG TAMPILAN 3D
// ======================================

function resetView() {
  camera.position.set(0, 0.9, 4.5)

  controls.target.set(0, 0.7, 0)
  controls.update()
}

resetButton?.addEventListener('click', resetView)

// ======================================
// RESPONSIVE
// ======================================

function resizeRenderer() {
  if (!container) return

  const width = container.clientWidth
  const height = container.clientHeight

  if (!width || !height) return

  camera.aspect = width / height
  camera.updateProjectionMatrix()

  renderer.setSize(width, height)
}

window.addEventListener('resize', resizeRenderer)

// ======================================
// ANIMASI THREE.JS
// ======================================

let animationFrameId

function animate() {
  animationFrameId = requestAnimationFrame(animate)

  controls.update()

  const delta = clock.getDelta()

  if (avatarMixer) {
    avatarMixer.update(delta)
  }

  renderer.render(scene, camera)
}

// ======================================
// INISIALISASI
// ======================================

updateNarration()
resetAudioButtons()

resizeRenderer()
animate()

// Kamera dan model dimuat otomatis
startCamera()
loadModels()

// ======================================
// MEMBERSIHKAN RESOURCE
// ======================================

function disposeModel(model) {
  if (!model) return

  model.traverse(object => {
    if (!object.isMesh) return

    object.geometry?.dispose()

    if (Array.isArray(object.material)) {
      object.material.forEach(material => material.dispose())
    } else {
      object.material?.dispose()
    }
  })
}

window.addEventListener('pagehide', () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => {
      track.stop()
    })
  }

  if (video) {
    video.srcObject = null
  }

  window.speechSynthesis?.cancel()

  cancelAnimationFrame(animationFrameId)

  avatarMixer?.stopAllAction()
  controls.dispose()

  disposeModel(collectionModel)
  disposeModel(avatarModel)

  renderer.dispose()
})
