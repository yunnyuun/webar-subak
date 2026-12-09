
const video = document.querySelector('#camera-preview')
const startButton = document.querySelector('#start-camera')
const stopButton = document.querySelector('#stop-camera')
const statusText = document.querySelector('#status')

let cameraStream = null

startButton.addEventListener('click', async () => {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Akses kamera tidak tersedia. Gunakan HTTPS atau localhost.')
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

    statusText.textContent = 'Kamera berhasil diaktifkan!'
    startButton.disabled = true
    stopButton.disabled = false

  } catch (error) {
    console.error('Kesalahan kamera:', error)
    statusText.textContent =
      'Kamera gagal dibuka: ' + error.name + ' - ' + error.message
  }
})

stopButton.addEventListener('click', () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
    cameraStream = null
  }

  video.srcObject = null
  statusText.textContent = 'Kamera sudah ditutup.'
  startButton.disabled = false
  stopButton.disabled = true
})

window.addEventListener('pagehide', () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
  }
})
