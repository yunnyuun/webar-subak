
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import './ar.css'
import { collections } from './data/collections.js'

// ===============================
// ELEMENT HTML
// ===============================

const video = document.querySelector('#camera-preview')
const statusText = document.querySelector('#status')
const arContainer = document.querySelector('#ar-container')

const languageSelect = document.querySelector('#guide-language')
const playAudioButton = document.querySelector('#play-audio')
const pauseAudioButton = document.querySelector('#pause-audio')
const resumeAudioButton = document.querySelector('#resume-audio')
const stopAudioButton = document.querySelector('#stop-audio')

const guideDescription = document.querySelector('#guide-description')
const audioStatus = document.querySelector('#audio-status')

const collectionName = document.querySelector('#collection-name')
const collectionMaterial = document.querySelector('#collection-material')
const collectionFunction = document.querySelector('#collection-function')
const collectionUsage = document.querySelector('#collection-usage')

let cameraStream = null
let currentUtterance = null
let audioState = 'idle'

let collectionModel = null
let avatarModel = null

// ===============================
// MODEL PATH DAN DATA KOLEKSI
// ===============================

const params = new URLSearchParams(window.location.search)

const collectionPath =
  params.get('model') || '/models/koleksi/ob-1.glb'

const avatarPath = '/models/avatar/avatar.glb'

const collectionId = Number(params.get('id'))

const selectedCollection =
  collections.find(item => item.id === collectionId) || collections[0]

// ===============================
// INFORMASI KOLEKSI
// ===============================

function updateCollectionInformation() {
  if (!selectedCollection) {
    collectionName.textContent = 'Koleksi tidak ditemukan'
    collectionMaterial.textContent = '-'
    collectionFunction.textContent = '-'
    collectionUsage.textContent = '-'
    return
  }

  collectionName.textContent = selectedCollection.name || '-'
  collectionMaterial.textContent = selectedCollection.material || '-'
  collectionFunction.textContent = selectedCollection.function || '-'
  collectionUsage.textContent = selectedCollection.usage || '-'
}

updateCollectionInformation()

// ===============================
// THREE.JS SCENE
// ===============================

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(
  45,
  arContainer.clientWidth / arContainer.clientHeight,
  0.1,
  100
)

camera.position.set(0, 0, 6.5)

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true
})

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

renderer.setSize(
  arContainer.clientWidth,
  arContainer.clientHeight
)

renderer.setClearColor(0x000000, 0)

arContainer.appendChild(renderer.domElement)

// ===============================
// LIGHTING
// ===============================

const ambientLight = new THREE.AmbientLight(0xffffff, 2)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 2)
directionalLight.position.set(3, 5, 5)
scene.add(directionalLight)

// ===============================
// KONTROL OBJE 3D TERPISAH
// ===============================

const canvas = renderer.domElement

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

// Menyimpan objek yang sedang dipilih
let activeModel = null

// Menyimpan posisi jari atau pointer
const activePointers = new Map()

let previousX = 0
let previousY = 0
let previousPinchDistance = 0

canvas.style.touchAction = 'none'
canvas.style.cursor = 'grab'

// Menghitung jarak dua jari
function getPinchDistance() {
  const points = Array.from(activePointers.values())

  if (points.length < 2) return 0

  const dx = points[0].x - points[1].x
  const dy = points[0].y - points[1].y

  return Math.sqrt(dx * dx + dy * dy)
}

// Mendeteksi objek yang disentuh
function selectModel(x, y) {
  const rect = canvas.getBoundingClientRect()

  pointer.x = ((x - rect.left) / rect.width) * 2 - 1
  pointer.y = -((y - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(pointer, camera)

  const collectionHits = collectionModel
    ? raycaster.intersectObject(collectionModel, true)
    : []

  const avatarHits = avatarModel
    ? raycaster.intersectObject(avatarModel, true)
    : []

  const collectionDistance =
    collectionHits.length > 0
      ? collectionHits[0].distance
      : Infinity

  const avatarDistance =
    avatarHits.length > 0
      ? avatarHits[0].distance
      : Infinity

  if (
    collectionDistance === Infinity &&
    avatarDistance === Infinity
  ) {
    return null
  }

  return collectionDistance < avatarDistance
    ? collectionModel
    : avatarModel
}

// Saat objek disentuh
function handlePointerDown(event) {
  event.preventDefault()

  // Hanya memilih objek saat sentuhan pertama
  if (activePointers.size === 0) {
    activeModel = selectModel(event.clientX, event.clientY)

    if (!activeModel) return

    canvas.style.cursor = 'grabbing'

    previousX = event.clientX
    previousY = event.clientY
  }

  activePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  })

  if (activePointers.size === 2) {
    previousPinchDistance = getPinchDistance()
  }

  canvas.setPointerCapture(event.pointerId)
}

// Saat objek digerakkan
function handlePointerMove(event) {
  if (!activeModel || !activePointers.has(event.pointerId)) {
    return
  }

  event.preventDefault()

  activePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  })

  // Dua jari = zoom objek yang dipilih
  if (activePointers.size === 2) {
    const currentDistance = getPinchDistance()

    if (previousPinchDistance > 0 && currentDistance > 0) {
      const zoomFactor = currentDistance / previousPinchDistance

      const currentScale = activeModel.scale.x

      const newScale = THREE.MathUtils.clamp(
        currentScale * zoomFactor,
        0.2,
        4
      )

      activeModel.scale.setScalar(newScale)
    }

    previousPinchDistance = currentDistance
    return
  }

  // Satu jari = rotasi objek yang dipilih
  if (activePointers.size === 1) {
    const deltaX = event.clientX - previousX
    const deltaY = event.clientY - previousY

    activeModel.rotation.y += deltaX * 0.01
    activeModel.rotation.x += deltaY * 0.01

    previousX = event.clientX
    previousY = event.clientY
  }
}

// Mengakhiri gerakan
function handlePointerUp(event) {
  activePointers.delete(event.pointerId)

  if (activePointers.size === 0) {
    activeModel = null
    previousPinchDistance = 0
    canvas.style.cursor = 'grab'
    return
  }

  // Jika satu jari masih tersisa setelah zoom
  const remainingPointer = Array.from(activePointers.values())[0]

  previousX = remainingPointer.x
  previousY = remainingPointer.y
  previousPinchDistance = 0
}

canvas.addEventListener('pointerdown', handlePointerDown)
canvas.addEventListener('pointermove', handlePointerMove)
canvas.addEventListener('pointerup', handlePointerUp)
canvas.addEventListener('pointercancel', handlePointerUp)

// Zoom menggunakan roda mouse setelah objek dipilih
canvas.addEventListener('wheel', (event) => {
  if (!activeModel) return

  event.preventDefault()

  const factor = event.deltaY < 0 ? 1.05 : 0.95

  const newScale = THREE.MathUtils.clamp(
    activeModel.scale.x * factor,
    0.2,
    4
  )

  activeModel.scale.setScalar(newScale)
}, { passive: false })

// ===============================
// MODEL LOADER
// ===============================

const loader = new GLTFLoader()


function prepareModel(object, targetSize) {
  // Memastikan transformasi model sudah diperbarui
  object.updateMatrixWorld(true)

  // Menghitung ukuran model
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())

  const maxDimension = Math.max(
    size.x,
    size.y,
    size.z
  )

  // Menyesuaikan ukuran model
  if (maxDimension > 0) {
    object.scale.multiplyScalar(targetSize / maxDimension)
  }

  object.updateMatrixWorld(true)

  // Menghitung ulang batas model
  const newBox = new THREE.Box3().setFromObject(object)
  const center = newBox.getCenter(new THREE.Vector3())

  // Memusatkan objek secara horizontal
  // Bagian bawah model berada pada titik Y = 0
  object.position.x -= center.x
  object.position.z -= center.z
  object.position.y -= newBox.min.y

  object.updateMatrixWorld(true)
}


// ===============================
// LOAD COLLECTION OBJECT
// ===============================

loader.load(
  collectionPath,

  (gltf) => {
    collectionModel = gltf.scene

    // Ukuran awal objek koleksi
    prepareModel(collectionModel, 2)

    // Posisi objek di sisi kiri
    collectionModel.position.set(-0.85, -1.2, 0)

    scene.add(collectionModel)

    console.log('Objek koleksi berhasil dimuat!')
  },

  undefined,

  (error) => {
    console.error('Gagal memuat koleksi:', error)
    statusText.textContent = 'Objek koleksi gagal dimuat.'
  }
)

// ===============================
// LOAD VIRTUAL GUIDE AVATAR
// ===============================
loader.load(
  avatarPath,

  (gltf) => {
    avatarModel = gltf.scene

    // Ukuran awal avatar
    prepareModel(avatarModel, 1.7)

    // Posisi avatar di sisi kanan
    avatarModel.position.set(0.85, -1.2, 0)

    scene.add(avatarModel)

    console.log('Avatar berhasil dimuat!')
  },

  undefined,

  (error) => {
    console.error('Gagal memuat avatar:', error)
  }
)


// ===============================
// AUTOMATIC BACK CAMERA
// ===============================

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Kamera membutuhkan HTTPS atau localhost.')
    }

    statusText.textContent = 'Meminta izin kamera...'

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

    statusText.textContent =
      'Kamera aktif. Selamat menggunakan AR Museum Subak.'

  } catch (error) {
    console.error('Kesalahan kamera:', error)

    statusText.textContent =
      'Kamera gagal dibuka: ' + error.message
  }
}

startCamera()

// ===============================
// RESPONSIVE MODEL DAN KAMERA
// ===============================

function updateSceneSize() {
  const width = arContainer.clientWidth
  const height = arContainer.clientHeight

  if (!width || !height) return

  camera.aspect = width / height
  camera.updateProjectionMatrix()

  renderer.setSize(width, height)
}

window.addEventListener('resize', updateSceneSize)

// ===============================
// ANIMATION
// ===============================

function animate() {
  requestAnimationFrame(animate)

  renderer.render(scene, camera)
}

animate()

// ===============================
// VIRTUAL GUIDE AUDIO
// ===============================

function createNarration(language) {
  if (!selectedCollection) {
    return 'Koleksi tidak ditemukan.'
  }

  const name = language === 'en-US'
    ? selectedCollection.nameEn || selectedCollection.name
    : selectedCollection.name

  const material = language === 'en-US'
    ? selectedCollection.materialEn || selectedCollection.material
    : selectedCollection.material

  const collectionFunction = language === 'en-US'
    ? selectedCollection.functionEn || selectedCollection.function
    : selectedCollection.function

  const usage = language === 'en-US'
    ? selectedCollection.usageEn || selectedCollection.usage
    : selectedCollection.usage

  if (language === 'en-US') {
    return `Hello! Welcome to Museum Subak.
    Today, I will introduce ${name}.
    This collection is made from ${material}.
    Its function is ${collectionFunction}.
    How to use it: ${usage}.
    Thank you for visiting Museum Subak.`
  }

  return `Halo! Selamat datang di Museum Subak.
  Pada kesempatan ini, saya akan memperkenalkan ${name}.
  Koleksi ini terbuat dari ${material}.
  Fungsinya adalah ${collectionFunction}.
  Cara penggunaannya adalah ${usage}.
  Terima kasih telah mengunjungi Museum Subak.`
}

// ===============================
// DESKRIPSI VIRTUAL GUIDE
// ===============================

function updateGuideDescription() {
  guideDescription.textContent = createNarration(languageSelect.value)
}

updateGuideDescription()

// ===============================
// STATUS TOMBOL AUDIO
// ===============================

function updateAudioButtons() {
  playAudioButton.disabled =
    audioState === 'playing' || audioState === 'paused'

  pauseAudioButton.disabled = audioState !== 'playing'

  resumeAudioButton.disabled = audioState !== 'paused'

  stopAudioButton.disabled =
    audioState !== 'playing' && audioState !== 'paused'
}

updateAudioButtons()

// ===============================
// MEMUTAR AUDIO
// ===============================

playAudioButton.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) {
    audioStatus.textContent = 'Browser tidak mendukung fitur suara.'
    return
  }

  window.speechSynthesis.cancel()

  const narration = new SpeechSynthesisUtterance(
    createNarration(languageSelect.value)
  )

  currentUtterance = narration

  narration.lang = languageSelect.value
  narration.rate = 0.9
  narration.pitch = 1

  narration.onstart = () => {
    audioState = 'playing'
    audioStatus.textContent = 'Virtual Guide sedang berbicara...'
    updateAudioButtons()
  }

  narration.onend = () => {
    audioState = 'idle'
    audioStatus.textContent = 'Penjelasan selesai.'
    currentUtterance = null
    updateAudioButtons()
  }

  narration.onerror = (event) => {
    audioState = 'idle'
    audioStatus.textContent = 'Terjadi kesalahan audio: ' + event.error
    currentUtterance = null
    updateAudioButtons()
  }

  window.speechSynthesis.speak(narration)
})

// ===============================
// JEDA AUDIO
// ===============================

pauseAudioButton.addEventListener('click', () => {
  if (audioState !== 'playing') return

  window.speechSynthesis.pause()

  audioState = 'paused'
  audioStatus.textContent = 'Penjelasan dijeda.'

  updateAudioButtons()
})

// ===============================
// LANJUTKAN AUDIO
// ===============================

resumeAudioButton.addEventListener('click', () => {
  if (audioState !== 'paused') return

  window.speechSynthesis.resume()

  audioState = 'playing'
  audioStatus.textContent = 'Virtual Guide melanjutkan penjelasan.'

  updateAudioButtons()
})

// ===============================
// BERHENTI AUDIO
// ===============================

stopAudioButton.addEventListener('click', () => {
  window.speechSynthesis.cancel()

  currentUtterance = null
  audioState = 'idle'

  audioStatus.textContent = 'Penjelasan dihentikan.'

  updateAudioButtons()
})

// ===============================
// MENGGANTI BAHASA
// ===============================

languageSelect.addEventListener('change', () => {
  window.speechSynthesis.cancel()

  currentUtterance = null
  audioState = 'idle'

  updateGuideDescription()

  audioStatus.textContent = 'Bahasa penjelasan telah diubah.'

  updateAudioButtons()
})

// ===============================
// CLEANUP KETIKA HALAMAN DITUTUP
// ===============================

window.addEventListener('pagehide', () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
    cameraStream = null
  }

  window.speechSynthesis.cancel()

  canvas.removeEventListener('pointerdown', handlePointerDown)
  canvas.removeEventListener('pointermove', handlePointerMove)
  canvas.removeEventListener('pointerup', handlePointerUp)
  canvas.removeEventListener('pointercancel', handlePointerUp)

  renderer.dispose()
})
