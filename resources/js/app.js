import Alpine from 'alpinejs'

Alpine.data('alert', function () {
  return {
    isVisible: false,
    dismiss() {
      this.isVisible = false
    },
    init() {
      setTimeout(() => {
        this.isVisible = true
      }, 80)
      setTimeout(() => {
        this.dismiss()
      }, 5000)
    },
  }
})

Alpine.data('themeToggle', function () {
  return {
    theme: 'light',
    init() {
      this.theme = this.$el.dataset.initialTheme || 'light'
    },
    toggle() {
      const next = this.theme === 'dark' ? 'light' : 'dark'
      this.theme = next
      document.documentElement.setAttribute('data-theme', next)
      document.cookie = `app_theme=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    },
  }
})

Alpine.data('mobileNav', function () {
  return {
    open: false,
    pathname: window.location.pathname,
    toggle() { this.open = !this.open },
    close() { this.open = false },
    isActive(path) { return this.pathname === path },
  }
})

Alpine.data('heroCarousel', function () {
  return {
    active: 0,
    rotationTimer: null,
    rotationPaused: false,
    reducedMotion: false,
    motionQuery: null,
    visibilityHandler: null,
    motionHandler: null,
    slides: [
      {
        number: '01', category: 'Bienvenue', title: 'Une place\npour toi.',
        description: 'Découvre une communauté où la foi grandit et où chacun trouve sa place.',
        image: '/images/worship-hero.jpg', position: '52% 48%', tint: '#b547ed', layout: 'left',
        primaryLabel: 'Voir une prédication', primaryHref: '/enseignements', secondaryLabel: 'Découvrir l’église', secondaryHref: '#a-propos',
      },
      {
        number: '02', category: 'La foi', title: 'Dieu veut faire\nquelque chose\nde nouveau.',
        description: 'Dieu peut ouvrir un nouveau chapitre. Découvre les rencontres qui font vivre notre communauté.',
        image: '/images/worship-crowd.jpg', position: '50% 54%', tint: '#3187f5', layout: 'left',
        primaryLabel: 'Donner ma vie à Jésus', primaryHref: '#aide', secondaryLabel: 'Nos rencontres', secondaryHref: '/programme',
      },
      {
        number: '03', category: 'Invitation', title: 'Nous serions\nheureux de te\nrencontrer.',
        description: 'Tu veux rencontrer l’équipe ou tu as besoin d’aide ? Nous sommes là pour t’accueillir et t’écouter.',
        image: '/images/worship-leader.jpg', position: '53% 50%', tint: '#e74c88', layout: 'split',
        primaryLabel: 'Rencontrer l’équipe', primaryHref: '#aide', secondaryLabel: 'Besoin d’aide ?', secondaryHref: '#aide',
      },
    ],
    init() {
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      this.reducedMotion = this.motionQuery.matches
      this.motionHandler = (event) => {
        this.reducedMotion = event.matches
        if (this.reducedMotion) this.stopRotation()
        else this.startRotation()
      }
      this.visibilityHandler = () => {
        if (document.hidden) this.stopRotation()
        else this.startRotation()
      }

      this.motionQuery.addEventListener('change', this.motionHandler)
      document.addEventListener('visibilitychange', this.visibilityHandler)
      this.startRotation()
    },
    destroy() {
      this.stopRotation()
      this.motionQuery?.removeEventListener('change', this.motionHandler)
      document.removeEventListener('visibilitychange', this.visibilityHandler)
    },
    startRotation() {
      if (this.rotationTimer || this.rotationPaused || this.reducedMotion || document.hidden) return
      this.rotationTimer = window.setInterval(() => {
        this.active = (this.active + 1) % this.slides.length
      }, 7000)
    },
    stopRotation() {
      if (!this.rotationTimer) return
      window.clearInterval(this.rotationTimer)
      this.rotationTimer = null
    },
    pauseRotation() {
      this.rotationPaused = true
      this.stopRotation()
    },
    resumeRotation() {
      this.rotationPaused = false
      this.startRotation()
    },
    resetRotation() {
      this.stopRotation()
      this.startRotation()
    },
    goTo(index) {
      this.active = index
      this.resetRotation()
    },
    next() {
      this.active = (this.active + 1) % this.slides.length
      this.resetRotation()
    },
    previous() {
      this.active = (this.active - 1 + this.slides.length) % this.slides.length
      this.resetRotation()
    },
  }
})

document.querySelectorAll('[data-current-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear())
})

const backToTopButton = document.querySelector('[data-back-to-top]')
if (backToTopButton) {
  if ('IntersectionObserver' in window) {
    const backToTopObserver = new IntersectionObserver(([entry]) => {
      backToTopButton.classList.toggle('is-visible', entry.isIntersecting)
    }, { threshold: 0.5 })
    backToTopObserver.observe(backToTopButton)
  } else {
    backToTopButton.classList.add('is-visible')
  }
}

Alpine.start()
