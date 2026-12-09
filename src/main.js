
import './style.css'
import { collections } from './data/collections.js'

// ======================================
// STRUKTUR HALAMAN
// ======================================

document.querySelector('#app').innerHTML = `

<header class="navbar">

  <a href="#beranda" class="brand">
    <img
      src="/images/logo-museum-subak.png"
      alt="Logo Museum Subak"
      class="logo-museum"
    />

    <div class="brand-text">
      <h2>MUSEUM SUBAK</h2>
      <span>Media Edukasi Pertanian Tradisional</span>
    </div>
  </a>

  <button
    class="menu-toggle"
    aria-label="Buka menu navigasi"
    aria-expanded="false"
  >
    <span></span>
    <span></span>
    <span></span>
  </button>

  <nav class="nav-menu">
    <a href="#beranda">Beranda</a>
    <a href="#koleksi">Koleksi</a>
    <a href="#tentang">Tentang</a>
  </nav>

</header>

<main>

  <!-- BERANDA -->
  <section id="beranda" class="hero">

    <div class="hero-content">

      <p class="hero-label">
        MUSEUM MANDALA MATHIKA SUBAK
      </p>

      <h1>
        Kenali Alat<br>
        Pertanian<br>
        Tradisional Bali
      </h1>

      <p class="hero-description">
        Jelajahi koleksi alat pertanian tradisional Bali
        melalui visualisasi tiga dimensi dan pengalaman
        Augmented Reality.
      </p>

      <a href="#koleksi" class="start-button">
        Mulai Jelajah Koleksi
      </a>

    </div>

    <div class="hero-illustration">
      <div class="sun"></div>
      <div class="hill hill-one"></div>
      <div class="hill hill-two"></div>
      <div class="hill hill-three"></div>
    </div>

    <div class="hero-bottom-text">
      Mengenal warisan budaya, menjaga pengetahuan pertanian Bali.
    </div>

  </section>

  <!-- DAFTAR KOLEKSI -->
  <section id="koleksi" class="collection-section">

    <div class="collection-heading">

      <div>
        <p class="section-label">JELAJAHI MUSEUM</p>
        <h2>Koleksi Pertanian</h2>
        <p class="section-description">
          Temukan berbagai alat yang digunakan
          dalam kegiatan pertanian tradisional Bali.
        </p>
      </div>

      <span class="collection-count" id="collection-count">
        ${collections.length} Koleksi
      </span>

    </div>

    <div class="search-box">
      <span class="search-icon">⌕</span>
      <input
        type="search"
        id="collection-search"
        placeholder="Nama alat..."
        aria-label="Cari nama koleksi"
      />
    </div>

    <div
      class="collection-grid"
      id="collection-list"
    ></div>

    <p class="no-results" id="no-results" hidden>
      Koleksi tidak ditemukan.
    </p>

  </section>

  <!-- TENTANG -->
  <section id="tentang" class="about-section">

    <p class="section-label">TENTANG MEDIA EDUKASI</p>

    <h2>Mengenal Warisan Pertanian Tradisional Bali</h2>

    <p>
      Media edukasi berbasis WebAR ini dikembangkan
      untuk membantu masyarakat mengenal koleksi
      pertanian tradisional Museum Mandala Mathika Subak
      melalui visualisasi tiga dimensi dan pemandu virtual.
    </p>

    <a href="#koleksi" class="about-button">
      Jelajahi Koleksi
    </a>

  </section>

</main>

<footer class="footer">
  <h3>MUSEUM MANDALA MATHIKA SUBAK</h3>
  <p>Media Edukasi Berbasis WebAR</p>
  <span>© 2026 Media Edukasi Pertanian Tradisional</span>
</footer>

`

// ======================================
// MENU HAMBURGER
// ======================================

const menuToggle = document.querySelector('.menu-toggle')
const navMenu = document.querySelector('.nav-menu')

menuToggle.addEventListener('click', () => {

  navMenu.classList.toggle('active')

  const isOpen = navMenu.classList.contains('active')

  menuToggle.setAttribute('aria-expanded', isOpen)

})

navMenu.querySelectorAll('a').forEach(link => {

  link.addEventListener('click', () => {

    navMenu.classList.remove('active')
    menuToggle.setAttribute('aria-expanded', 'false')

  })

})

// ======================================
// MENAMPILKAN KARTU KOLEKSI
// ======================================


const collectionList = document.querySelector('#collection-list')
const searchInput = document.querySelector('#collection-search')
const noResults = document.querySelector('#no-results')
const collectionCount = document.querySelector('#collection-count')

function displayCollections(data) {

  collectionList.innerHTML = data.map(item => `

    <article class="collection-card">

      <a
        href="/detail.html?id=${encodeURIComponent(item.id)}"
        class="collection-card-link"
        aria-label="Lihat detail ${item.name}"
      >

        <div class="collection-image">

          <img
            src="${item.image}"
            alt="${item.name}"
            loading="lazy"
            onerror="this.style.display='none'"
          />

        </div>

        <div class="collection-info">

          <span class="card-category">
            ${item.category || 'Alat Pertanian'}
          </span>

          <h3>${item.name}</h3>

          <span class="card-link">
            Lihat Detail →
          </span>

        </div>

      </a>

    </article>

  `).join('')

  noResults.hidden = data.length !== 0

  collectionCount.textContent =
    `${data.length} Koleksi`

}

// Tampilkan seluruh 25 koleksi
displayCollections(collections)


// ======================================
// PENCARIAN KOLEKSI
// ======================================

searchInput.addEventListener('input', () => {

  const keyword = searchInput.value
    .toLowerCase()
    .trim()

  const filteredCollections = collections.filter(item => {

    return (
      item.name.toLowerCase().includes(keyword) ||
      item.category.toLowerCase().includes(keyword)
    )

  })

  displayCollections(filteredCollections)

})
