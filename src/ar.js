
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import './ar.css'
import { collections } from './data/collections.js'

// ======================================
// ELEMENT HTML
// ======================================

const container = document.querySelector('#ar-container')
const statusText = document.querySelector('#status')
const surfaceGuide = document.querySelector('#surface-guide')
const surfaceInstruction = document.querySelector('#surface-instruction')

const startButton = document.querySelector('#start-ar')
const resetButton = document.querySelector('#reset-ar')
const removeButton = document.querySelector('#remove-object')

const languageSelect = document.querySelector('#guide-language')
const playButton = document.querySelector('#play-audio')
const pauseButton = document.querySelector('#pause-audio')
const resumeButton = document.querySelector('#resume-audio')
const stopButton = document.querySelector('#stop-audio')

const audioStatus = document.querySelector('#audio-status')
const guideDescription = document.querySelector('#guide-description')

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
// THREE.JS
// ======================================

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.01,
  20
)

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true
})

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.xr.enabled = true
renderer.xr.setReferenceSpaceType('local')
renderer.setClearColor(0x000000, 0)

container.appendChild(renderer.domElement)

// Pencahayaan objek 3D

const ambientLight = new THREE.HemisphereLight(
  0xffffff,
  0x777777,
  2
)

scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(
  0xffffff,
  2
)

directionalLight.position.set(1, 3, 2)
scene.add(directionalLight)

// ======================================
// RETICLE / PENANDA PERMUKAAN
// ======================================

const reticleGeometry = new THREE.RingGeometry(
  0.07,
  0.10,
  32
)

const reticleMaterial = new THREE.MeshBasicMaterial({
  color: 0x80ff9b,
  side: THREE.DoubleSide
})

const reticle = new THREE.Mesh(
  reticleGeometry,
  reticleMaterial
)

reticle.geometry.rotateX(-Math.PI / 2)
reticle.matrixAutoUpdate = false
reticle.visible = false

scene.add(reticle)

// ======================================
// MODEL KOLEKSI DAN AVATAR
// ======================================

const loader = new GLTFLoader()

let collectionModel = null
let avatarModel = null
let placedGroup = null

let placed = false
let hitTestSource = null
let currentSession = null

// Menyesuaikan ukuran model GLB

function prepareModel(model, targetSize) {
  const wrapper = new THREE.Group()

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
    throw new Error('Ukuran model 3D tidak valid.')
  }

  const scale = targetSize / maxDimension

  model.scale.setScalar(scale)

  model.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  )

  wrapper.add(model)

  return wrapper
}

// Memuat model koleksi dan avatar

async function loadModels() {
  if (collectionModel && avatarModel) {
    return
  }

  setStatus('Memuat objek 3D dan avatar...')

  try {
    const collectionGLTF = await loader.loadAsync(
      collectionModelPath
    )

    collectionModel = prepareModel(
      collectionGLTF.scene,
      0.45
    )

    try {
      const avatarGLTF = await loader.loadAsync(
        avatarModelPath
      )

      avatarModel = prepareModel(
        avatarGLTF.scene,
        0.8
      )
    } catch (error) {
      console.error('Gagal memuat avatar:', error)
      avatarModel = null
      setStatus('Objek berhasil dimuat, tetapi avatar tidak tersedia.')
    }

    return true
  } catch (error) {
    console.error('Gagal memuat koleksi:', error)
    setStatus('Model koleksi gagal dimuat. Periksa lokasi file GLB.')
    return false
  }
}

// ======================================
// STATUS DAN KONTROL
// ======================================

function setStatus(message) {
  statusText.textContent = message
}

function updateControls() {
  resetButton.disabled = !placed
  removeButton.disabled = !placed

  playButton.disabled = !placed
  pauseButton.disabled = !placed
  resumeButton.disabled = !placed
  stopButton.disabled = !placed
}

// ======================================
// NARASI VIRTUAL GUIDE
// ======================================

function getNarration() {
  const language = languageSelect.value
  const item = selectedCollection

  if (!item) {
    return language === 'en-US'
      ? 'Collection information is not available.'
      : 'Informasi koleksi belum tersedia.'
  }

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
    return `Hello! Welcome to the Subak Museum. 
    Today, let us learn about ${name}.
    This collection is made from ${material}.
    Its function is ${functionText}.
    It is used by ${usage}.
    Thank you for visiting the Subak Museum.`
  }

  return `Om Swastyastu! Selamat datang di Museum Subak.
  Kali ini, mari kita mengenal ${name}.
  Koleksi ini terbuat dari ${material}.
  Fungsinya adalah ${functionText}.
  Cara penggunaannya yaitu ${usage}.
  Terima kasih telah mengenal koleksi Museum Subak.`
}

function updateNarrationDescription() {
  guideDescription.textContent = getNarration()
}

function updateAudioStatus(message) {
  audioStatus.textContent = message
}

function speakNarration() {
  if (!('speechSynthesis' in window)) {
    updateAudioStatus('Browser tidak mendukung fitur suara.')
    return
  }

  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(
    getNarration()
  )

  utterance.lang = languageSelect.value
  utterance.rate = 0.9
  utterance.pitch = 1

  utterance.onstart = () => {
    updateAudioStatus('Pemandu virtual sedang menjelaskan...')
  }

  utterance.onend = () => {
    updateAudioStatus('Penjelasan selesai.')
  }

  utterance.onerror = () => {
    updateAudioStatus('Audio tidak dapat diputar.')
  }

  window.speechSynthesis.speak(utterance)
}

// ======================================
// PENEMPATAN OBJEK DAN AVATAR
// ======================================

function placeModels() {
  if (!reticle.visible || placed || !collectionModel) {
    return
  }

  placedGroup = new THREE.Group()

  // Objek koleksi di sebelah kiri

  const collectionClone = collectionModel.clone(true)
  collectionClone.position.set(-0.35, 0, 0)

  placedGroup.add(collectionClone)

  // Avatar di sebelah kanan

  if (avatarModel) {
    const avatarClone = avatarModel.clone(true)
    avatarClone.position.set(0.4, 0, 0)

    placedGroup.add(avatarClone)
  }

  // Mengikuti posisi dan arah permukaan yang terdeteksi

  placedGroup.matrixAutoUpdate = false
  placedGroup.matrix.copy(reticle.matrix)

  scene.add(placedGroup)

  placed = true
  reticle.visible = false

  surfaceGuide.style.display = 'none'

  setStatus('Koleksi berhasil ditempatkan.')

  updateControls()
  updateNarrationDescription()

  // Narasi otomatis setelah penempatan

  speakNarration()
}

// ======================================
// RESET DAN HAPUS OBJEK
// ======================================
function removePlacedModels() {
  if (placedGroup) {
    scene.remove(placedGroup)
    placedGroup = null
  }

  placed = false
  reticle.visible = false

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }

  surfaceGuide.style.display = 'block'

  setStatus('Arahkan kamera ke permukaan datar.')

  updateControls()
  updateAudioStatus('Audio belum diputar.')
}

// ======================================
// WEBXR HIT TEST
// ======================================

async function startAR() {
  if (!window.isSecureContext) {
    setStatus('AR memerlukan koneksi HTTPS atau localhost.')
    return
  }

  if (!navigator.xr) {
    setStatus('Browser ini belum menyediakan dukungan WebXR.')
    return
  }

  try {
    setStatus('Memeriksa dukungan AR perangkat...')

    const supported = await navigator.xr.isSessionSupported(
      'immersive-ar'
    )

    if (!supported) {
      setStatus(
        'Perangkat atau browser belum mendukung WebXR AR. Surface Tracking tidak dapat dimulai.'
      )
      return
    }

    const modelsReady = await loadModels()

    if (!modelsReady) {
      return
    }

    setStatus('Memulai sesi AR...')

    const session = await navigator.xr.requestSession(
      'immersive-ar',
      {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['dom-overlay'],
        domOverlay: {
          root: document.querySelector('#ar-ui')
        }
      }
    )

    currentSession = session

    await renderer.xr.setSession(session)

    const viewerSpace = await session.requestReferenceSpace(
      'viewer'
    )

    hitTestSource = await session.requestHitTestSource({
      space: viewerSpace
    })

    const controller = renderer.xr.getController(0)

    controller.addEventListener('select', placeModels)

    scene.add(controller)

    startButton.disabled = true
    startButton.textContent = 'AR Aktif'

    setStatus('Pindai permukaan datar untuk menempatkan koleksi.')

    session.addEventListener('end', () => {
      if (hitTestSource) {
        hitTestSource.cancel()
        hitTestSource = null
      }

      currentSession = null

      removePlacedModels()

      startButton.disabled = false
      startButton.textContent = 'Mulai AR'

      setStatus('Sesi AR telah berakhir.')
    })

  } catch (error) {
    console.error('Kesalahan WebXR:', error)

    setStatus(
      'AR tidak dapat dimulai. Periksa dukungan perangkat dan izin browser.'
    )
  }
}

startButton.addEventListener('click', startAR)

// ======================================
// ANIMASI DAN DETEKSI PERMUKAAN
// ======================================

renderer.setAnimationLoop((time, frame) => {
  if (frame && hitTestSource && !placed) {
    const referenceSpace = renderer.xr.getReferenceSpace()

    const hitResults = frame.getHitTestResults(
      hitTestSource
    )

    if (hitResults.length > 0) {
      const hit = hitResults[0]

      const pose = hit.getPose(referenceSpace)

      if (pose) {
        reticle.visible = true

        reticle.matrix.fromArray(
          pose.transform.matrix
        )

        setStatus('Permukaan terdeteksi. Ketuk layar untuk menempatkan koleksi.')

        surfaceInstruction.textContent =
          'Permukaan terdeteksi. Ketuk layar.'
      }
    } else {
      reticle.visible = false

      setStatus('Mencari permukaan datar...')

      surfaceInstruction.textContent =
        'Arahkan kamera ke permukaan datar'
    }
  }

  renderer.render(scene, camera)
})

// ======================================
// KONTROL AUDIO
// ======================================

playButton.addEventListener('click', () => {
  if (placed) {
    speakNarration()
  }
})

pauseButton.addEventListener('click', () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.pause()
    updateAudioStatus('Penjelasan dijeda.')
  }
})

resumeButton.addEventListener('click', () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.resume()
    updateAudioStatus('Penjelasan dilanjutkan.')
  }
})

stopButton.addEventListener('click', () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    updateAudioStatus('Penjelasan dihentikan.')
  }
})

// ======================================
// PILIHAN BAHASA
// ======================================

languageSelect.addEventListener('change', () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }

  updateNarrationDescription()
  updateAudioStatus('Bahasa penjelasan telah diubah.')
})

// ======================================
// RESPONSIVE
// ======================================

window.addEventListener('resize', () => {
  const width = container.clientWidth
  const height = container.clientHeight

  if (!width || !height) return

  camera.aspect = width / height
  camera.updateProjectionMatrix()

  renderer.setSize(width, height)
})

// ======================================
// INISIALISASI
// ======================================

updateNarrationDescription()
updateControls()

if (!('speechSynthesis' in window)) {
  updateAudioStatus('Browser tidak mendukung fitur suara.')
}
