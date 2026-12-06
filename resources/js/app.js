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
    toggle() { this.open = !this.open },
    close() { this.open = false },
  }
})

Alpine.data('heroCarousel', function () {
  return {
    active: 0,
    slides: [
      {
        number: '01', category: 'Bienvenue', title: 'Une place\npour toi.',
        description: 'Une communauté où la foi grandit et où chacun trouve sa place.',
        image: '/images/worship-hero.jpg', position: '52% 48%', tint: '#b547ed', layout: 'left',
        primaryLabel: 'Découvrir l’église', primaryHref: '#a-propos', secondaryLabel: 'Besoin d’aide ?', secondaryHref: '#aide',
      },
      {
        number: '02', category: 'La foi', title: 'Dieu veut faire\nquelque chose\nde nouveau.',
        description: 'Prends le temps de découvrir la communauté et les rencontres qui rythment sa vie.',
        image: '/images/worship-crowd.jpg', position: '50% 54%', tint: '#3187f5', layout: 'left',
        primaryLabel: 'Nos rencontres', primaryHref: '#rencontres', secondaryLabel: 'Parole du jour', secondaryHref: '#parole',
      },
      {
        number: '03', category: 'Invitation', title: 'Nous serions\nheureux de te\nrencontrer.',
        description: 'Un accueil, un temps de partage et une place pour toi.',
        image: '/images/worship-leader.jpg', position: '53% 50%', tint: '#e74c88', layout: 'split',
        primaryLabel: 'Nous rencontrer', primaryHref: '#rencontres', secondaryLabel: 'Contacter l’équipe', secondaryHref: '#aide',
      },
    ],
    goTo(index) { this.active = index },
    next() { this.active = (this.active + 1) % this.slides.length },
    previous() { this.active = (this.active - 1 + this.slides.length) % this.slides.length },
  }
})

Alpine.start()
