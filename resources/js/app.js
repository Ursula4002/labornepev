import Alpine from 'alpinejs'

function showVideoSizeToast() {
  document.querySelector('[data-video-size-toast]')?.remove()
  const toast = document.createElement('div')
  toast.dataset.videoSizeToast = ''
  toast.className = 'fixed right-4 top-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-2xl border border-rose-300 bg-white p-4 text-[#44232a] shadow-xl sm:right-6 sm:max-w-sm'
  toast.setAttribute('role', 'alert')
  const icon = document.createElement('span')
  icon.className = 'flex size-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700'
  icon.innerHTML = '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  icon.setAttribute('aria-hidden', 'true')
  const message = document.createElement('div')
  const title = document.createElement('p')
  title.className = 'm-0 text-sm font-bold'
  title.textContent = 'Vidéo trop volumineuse'
  const detail = document.createElement('p')
  detail.className = 'mb-0 mt-1 text-sm text-[#6e424a]'
  detail.textContent = 'Aucune vidéo n’a été importée. Choisis un fichier de 20 Mo maximum.'
  message.append(title, detail)
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'flex size-8 shrink-0 items-center justify-center rounded-full text-rose-700 hover:bg-rose-100'
  close.setAttribute('aria-label', 'Fermer la notification')
  close.innerHTML = '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  close.addEventListener('click', () => toast.remove())
  toast.append(icon, message, close)
  document.body.append(toast)
  window.setTimeout(() => toast.remove(), 12000)
}

document.querySelectorAll('[data-testimony-file]').forEach((field) => {
  const input = field.querySelector('input[type="file"]')
  const name = field.querySelector('[data-file-name]')
  input?.addEventListener('change', () => {
    const file = input.files?.[0]
    if (file && file.size > 20 * 1024 * 1024) {
      input.value = ''
      if (name) name.textContent = 'Aucune vidéo sélectionnée'
      showVideoSizeToast()
      return
    }
    if (name) name.textContent = file?.name || 'Aucune vidéo sélectionnée'
  })
})

document.querySelectorAll('[data-cover-input]').forEach((field) => {
  const input = field.querySelector('input[type="file"]')
  const preview = field.querySelector('[data-cover-preview]')
  const placeholder = field.querySelector('[data-cover-placeholder]')
  const name = field.querySelector('[data-cover-name]')
  let objectUrl = ''
  input?.addEventListener('change', () => {
    const file = input.files?.[0]
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    if (!file || !preview || !placeholder || !name) return
    objectUrl = URL.createObjectURL(file)
    preview.src = objectUrl
    preview.classList.remove('hidden')
    placeholder.classList.add('hidden')
    placeholder.classList.remove('grid')
    name.textContent = file.name
  })
})

const testimonyList = document.querySelector('#histoires')
if (testimonyList) {
  const mobile = window.matchMedia('(max-width: 767px)')
  const syncTestimonyPageSize = () => {
    const url = new URL(window.location.href)
    const size = mobile.matches ? '2' : '4'
    if ((url.searchParams.get('size') || '4') !== size) {
      url.searchParams.set('size', size)
      url.searchParams.delete('page')
      window.location.replace(url)
    }
  }
  syncTestimonyPageSize()
  mobile.addEventListener('change', syncTestimonyPageSize)
}

document.querySelectorAll('[data-success-toast]').forEach((toast) => {
  const dismiss = () => toast.remove()
  toast.querySelector('[data-dismiss-toast]')?.addEventListener('click', dismiss)
  window.setTimeout(dismiss, 12000)
})

document.querySelectorAll('[data-video-cover]').forEach((image) => {
  image.addEventListener('error', () => { image.hidden = true })
  if (image.complete && !image.naturalWidth) image.hidden = true
})

const teachingVideoDialog = document.querySelector('#teaching-video-dialog')
if (teachingVideoDialog) {
  const player = teachingVideoDialog.querySelector('[data-video-player]')
  document.querySelectorAll('[data-embed-video]').forEach((button) => {
    button.addEventListener('click', () => {
      const source = teachingVideoDialog.querySelector('[data-video-source]')
      const videoSource = button.dataset.videoSource || ''
      let isFacebook = false
      try {
        isFacebook = /(^|\.)facebook\.com$/i.test(new URL(videoSource).hostname)
      } catch {}
      source.href = videoSource
      source.textContent = isFacebook
        ? 'Voir sur Facebook ↗'
        : 'Ouvrir la vidéo d’origine ↗'
      teachingVideoDialog.querySelector('[data-video-help]').textContent = isFacebook
        ? 'Cette vidéo est hébergée sur Facebook.'
        : 'Si la vidéo ne se lance pas, ouvre-la sur sa plateforme d’origine.'
      const frame = document.createElement('iframe')
      const embedUrl = new URL(button.dataset.embedVideo, window.location.href)
      if (isFacebook) embedUrl.searchParams.set('locale', 'fr_FR')
      frame.src = embedUrl.href
      frame.title = 'Lecteur de la prédication'
      frame.className = 'size-full border-0'
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
      frame.allowFullscreen = true
      player.replaceChildren(frame)
      teachingVideoDialog.showModal()
    })
  })
  teachingVideoDialog.querySelector('[data-close-video]').addEventListener('click', () => teachingVideoDialog.close())
  teachingVideoDialog.addEventListener('click', (event) => {
    if (event.target === teachingVideoDialog) teachingVideoDialog.close()
  })
  teachingVideoDialog.addEventListener('close', () => player.replaceChildren())
}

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
    openDropdown: null,
    mobileGroups: { programme: false, parole: false, temoignages: false, aide: false },
    pathname: window.location.pathname,
    activeHomeSection: window.location.hash.slice(1) || 'accueil',
    sectionObserver: null,
    hashHandler: null,
    init() {
      this.hashHandler = () => {
        if (window.location.pathname === '/') this.activeHomeSection = window.location.hash.slice(1) || 'accueil'
      }
      window.addEventListener('hashchange', this.hashHandler)

      if (this.pathname !== '/' || typeof IntersectionObserver === 'undefined') return
      this.sectionObserver = new IntersectionObserver((entries) => {
        const visibleSection = entries.find((entry) => entry.isIntersecting)
        if (visibleSection) this.activeHomeSection = visibleSection.target.id
      }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 })

      const homeSectionIds = ['accueil', 'a-propos', 'rencontres', 'evenements', 'predications', 'parole', 'aide', 'contact']
      homeSectionIds
        .map((id) => document.getElementById(id))
        .filter(Boolean)
        .forEach((section) => this.sectionObserver.observe(section))
    },
    destroy() {
      window.removeEventListener('hashchange', this.hashHandler)
      this.sectionObserver?.disconnect()
    },
    toggle() { this.open = !this.open },
    close() {
      this.open = false
      this.openDropdown = null
      this.mobileGroups = { programme: false, parole: false, temoignages: false, aide: false }
    },
    showDropdown(group) { this.openDropdown = group },
    closeDropdown(group) { if (this.openDropdown === group) this.openDropdown = null },
    closeDropdownOnFocus(event, group) {
      if (!event.currentTarget.contains(event.relatedTarget)) this.closeDropdown(group)
    },
    toggleMobileGroup(group) { this.mobileGroups[group] = !this.mobileGroups[group] },
    isActive(path) {
      const [pathname, fragment] = path.split('#')
      if (this.pathname !== pathname) return false
      if (pathname === '/') return fragment ? this.activeHomeSection === fragment : this.activeHomeSection === 'accueil'
      if (fragment) return window.location.hash === `#${fragment}`
      return true
    },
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
        image: '/images/hero-priere.jpg', position: '55% 45%', tint: '#b547ed', layout: 'left',
        primaryLabel: 'Voir une prédication', primaryHref: '/enseignements', secondaryLabel: 'Découvrir l’église', secondaryHref: '#a-propos',
      },
      {
        number: '02', category: 'La foi', title: 'Dieu veut faire\nquelque chose\nde nouveau.',
        description: 'Dieu peut ouvrir un nouveau chapitre. Découvre les rencontres qui font vivre notre communauté.',
        image: '/images/hero-culte-couleur.jpg', position: '50% 54%', tint: '#3187f5', layout: 'left',
        primaryLabel: 'Donner ma vie à Jésus', primaryHref: '#aide', secondaryLabel: 'Nos rencontres', secondaryHref: '/programme',
      },
      {
        number: '03', category: 'Invitation', title: 'Nous serions\nheureux de te\nrencontrer.',
        description: 'Tu veux rencontrer l’équipe ou tu as besoin d’aide ? Nous sommes là pour t’accueillir et t’écouter.',
        image: '/images/hero-culte-noir-blanc.jpg', position: '50% 50%', tint: '#e74c88', layout: 'split',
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

Alpine.data('supportCarousel', function () {
  return {
    activeSlide: 0,
    selectedAction: null,
    requestSent: false,
    anonymous: false,
    rotationTimer: null,
    pointerInside: false,
    focusWithin: false,
    reducedMotion: false,
    motionQuery: null,
    visibilityHandler: null,
    motionHandler: null,
    returnFocus: null,
    preloadedImages: [],
    slides: [
      {
        number: '01',
        title: 'Tu n’as pas besoin d’être parfait.',
        message: 'Tu n’as pas besoin d’avoir tout réglé dans ta vie pour venir à Dieu. Tu n’as pas besoin de cacher tes erreurs, tes blessures ou tes faiblesses. Viens simplement tel que tu es. Il t’accueille avec amour.',
        image: '/images/support-cross.jpg',
        imageAlt: 'Une croix en bois portant un tissu rouge',
        verse: 'Matthieu 9:12',
        verseText: '« Ce ne sont pas les bien-portants qui ont besoin de médecin, mais les malades. »',
        action: 'salvation',
        actionLabel: 'Je veux faire un premier pas',
      },
      {
        number: '02',
        title: 'Tu n’as pas à faire semblant.',
        message: 'Tu souris devant les autres, tu réponds que tout va bien, mais au fond de toi, tu traverses peut-être une période difficile. Tu n’as pas à porter tout cela seul. Dieu connaît ton cœur, et nous sommes là pour t’écouter, sans jugement.',
        image: '/images/support-hand.jpg',
        imageAlt: 'Une main ouverte offerte en signe d’accueil et de soutien',
        verse: 'Matthieu 11:28',
        verseText: '« Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos. »',
        action: 'conversation',
        actionLabel: 'J’ai besoin de parler',
      },
      {
        number: '03',
        title: 'Même si tu as perdu espoir, ton histoire ne s’arrête pas là.',
        message: 'Peut-être que tu as connu des déceptions, des échecs ou des saisons que tu n’aurais jamais imaginé traverser. Mais ce que tu vis aujourd’hui ne définit pas toute ton histoire. Il y a encore de l’espérance.',
        image: '/images/support-thorns.jpg',
        imageAlt: 'Une couronne d’épines, symbole de la souffrance du Christ',
        verse: 'Jérémie 29:11',
        verseText: '« Je connais les projets que j’ai conçus en votre faveur : des projets de paix et non de malheur, afin de vous assurer un avenir plein d’espérance. »',
        action: 'prayer',
        actionLabel: 'J’ai besoin de prière',
      },
      {
        number: '04',
        title: 'Tu n’es pas obligé de traverser cela seul.',
        message: 'Il y a des moments où l’on a simplement besoin de parler, d’être écouté ou que quelqu’un prie avec nous. Tu n’as pas à trouver les mots parfaits. Notre église veut être une famille où tu peux trouver une écoute et du soutien.',
        image: '/images/support-hand.jpg',
        imageAlt: 'Une main ouverte offerte en signe d’accueil et de soutien',
        verse: 'Galates 6:2',
        verseText: '« Aidez-vous les uns les autres à porter vos fardeaux : vous obéirez ainsi à la loi du Christ. »',
        action: 'conversation',
        actionLabel: 'Parler à quelqu’un',
      },
      {
        number: '05',
        title: 'Dieu ne te condamne pas. Il t’offre un nouveau départ.',
        message: 'Peut-être que ton passé te pèse encore. Peut-être que tu regrettes certaines décisions et que tu as du mal à te pardonner. Mais Dieu ne te réduit pas à tes erreurs. Son amour t’offre la possibilité de repartir sur de nouvelles bases. Tu peux revenir à lui, recevoir son pardon et choisir un nouveau chemin.',
        image: '/images/support-cross.jpg',
        imageAlt: 'Une croix en bois portant un tissu rouge',
        verse: 'Jean 8:10-11',
        verseText: 'Jésus dit à la femme : « Je ne te condamne pas non plus : va, et ne pèche plus. »',
        action: 'salvation',
        actionLabel: 'Je veux recommencer avec Dieu',
      },
      {
        number: '06',
        title: 'Et si tu cessais de chercher seul ?',
        message: 'Tu as peut-être longtemps cherché un sens à ta vie, essayé de trouver des réponses par toi-même, de tout contrôler ou même fui Dieu. Mais as-tu pensé à celui qui, depuis le début, t’invite à venir à lui ?\n\nUn Roi a donné sa vie pour toi. Jésus a accepté de mourir afin que tu puisses avoir accès au Père et recevoir la vie éternelle. Alors, pourquoi continuer à avancer seul ? Et si tu décidais aujourd’hui de lui confier ta vie, de lui laisser la première place et de le laisser guider tes pas ?',
        image: '/images/easter-postcard.jpg',
        imageAlt: 'Une croix dessinée avec une couronne d’épines sur fond clair',
        verse: 'Jean 3:16',
        verseText: '« Car Dieu a tant aimé le monde qu’il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu’il ait la vie éternelle. »',
        action: 'salvation',
        actionLabel: 'Je veux donner ma vie à Jésus',
        actionIcon: 'cross',
      },
    ],
    init() {
      const uniqueImages = [...new Set(this.slides.map((slide) => slide.image))]
      this.preloadedImages = uniqueImages.map((source) => {
        const image = new Image()
        image.src = source
        return image
      })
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
      if (this.rotationTimer || this.pointerInside || this.focusWithin || this.selectedAction || this.reducedMotion || document.hidden) return
      this.rotationTimer = window.setInterval(() => {
        this.activeSlide = (this.activeSlide + 1) % this.slides.length
      }, 20000)
    },
    stopRotation() {
      if (!this.rotationTimer) return
      window.clearInterval(this.rotationTimer)
      this.rotationTimer = null
    },
    resetRotation() {
      this.stopRotation()
      this.startRotation()
    },
    pauseForPointer() {
      this.pointerInside = true
      this.stopRotation()
    },
    resumeFromPointer() {
      this.pointerInside = false
      this.startRotation()
    },
    pauseForFocus() {
      this.focusWithin = true
      this.stopRotation()
    },
    resumeFromFocus(event) {
      if (event.currentTarget.contains(event.relatedTarget)) return
      this.focusWithin = false
      this.startRotation()
    },
    goToSlide(index) {
      this.activeSlide = index
      this.resetRotation()
    },
    nextSlide() {
      this.activeSlide = (this.activeSlide + 1) % this.slides.length
      this.resetRotation()
    },
    previousSlide() {
      this.activeSlide = (this.activeSlide - 1 + this.slides.length) % this.slides.length
      this.resetRotation()
    },
    openRequest(action) {
      this.selectedAction = action
      this.requestSent = false
      this.anonymous = false
      this.returnFocus = document.activeElement
      this.stopRotation()
      this.$nextTick(() => this.$refs.requestName?.focus())
    },
    closeRequest() {
      this.selectedAction = null
      this.requestSent = false
      this.$nextTick(() => this.returnFocus?.focus())
      this.startRotation()
    },
    submitRequest(event) {
      const formData = new FormData(event.currentTarget)
      const name = this.anonymous ? 'Anonyme' : String(formData.get('name') || '').trim()
      const phone = String(formData.get('phone') || '').trim()
      const message = String(formData.get('message') || '').trim()
      const actionLabel = this.selectedAction === 'salvation'
        ? 'Je souhaite parler de ma démarche de foi'
        : this.selectedAction === 'prayer'
          ? 'Je souhaite partager une demande de prière'
          : 'Je souhaite parler à quelqu’un de l’église'
      const text = `${actionLabel}\nPrénom : ${name || 'Anonyme'}\nTéléphone : ${phone || 'Non renseigné'}\nMessage : ${message || 'Je souhaite être recontacté(e).'}`
      window.open(`https://wa.me/243812634762?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
      this.requestSent = true
    },
  }
})

Alpine.data('testimonialsCarousel', function () {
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
        title: "Ton témoignage peut être la réponse de quelqu'un",
        heading: 'Et si ton histoire aidait quelqu’un à croire encore ?',
        paragraphs: [
          'Tu as peut-être prié pour une situation qui semblait sans issue. Tu as peut-être vu Dieu agir dans un moment où tu ne t’y attendais plus. Ou peut-être qu’il t’a simplement accompagné dans une période difficile.',
          'Ce que Dieu a fait dans ta vie mérite d’être raconté. Ce qui te semble parfois ordinaire peut être extraordinaire aux yeux de quelqu’un qui traverse aujourd’hui ce que tu as connu hier. Ton témoignage peut lui rappeler que Dieu est toujours à l’œuvre.',
        ],
      },
      {
        title: 'Les miracles n’appartiennent pas qu’au passé',
        heading: 'Dieu agit encore aujourd’hui. Ton histoire peut le rappeler.',
        paragraphs: [
          'On entend souvent parler des miracles d’autrefois, des grandes histoires de la Bible et de ce que Dieu a accompli dans la vie de ceux qui nous ont précédés. Mais Dieu n’a pas cessé d’agir.',
          'Il continue de restaurer, de relever, de guérir, d’ouvrir des portes et de transformer des vies. Tu as peut-être toi aussi une histoire à raconter. En la partageant, tu peux rappeler à quelqu’un que les miracles ne sont pas seulement des histoires du passé : Dieu agit encore aujourd’hui.',
        ],
      },
      {
        title: 'Ne sous-estime pas ce que Dieu a fait dans ta vie',
        heading: 'Ce qui te semble petit peut être immense pour quelqu’un d’autre.',
        paragraphs: [
          'Tu n’as pas besoin d’avoir vécu un miracle spectaculaire pour partager ton témoignage. Peut-être que Dieu t’a donné la force de tenir bon, qu’il t’a aidé à traverser une épreuve, qu’il a restauré une relation ou qu’il t’a simplement accordé une paix que tu ne trouvais plus.',
          'Ne minimise pas ce qu’il a fait pour toi. Ce témoignage qui te semble tout simple pourrait encourager quelqu’un qui en a profondément besoin. Ce n\'est pas l\'ampleur du miracle qui révèle sa grandeur, mais la grandeur de Celui qui l\'accomplit.',
        ],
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
      }, 18000)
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
    goTo(index) {
      this.active = index
      this.stopRotation()
      this.startRotation()
    },
    next() {
      this.goTo((this.active + 1) % this.slides.length)
    },
    previous() {
      this.goTo((this.active + this.slides.length - 1) % this.slides.length)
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

const testimonyDialog = document.querySelector('[data-testimony-dialog]')
if (testimonyDialog instanceof HTMLDialogElement) {
  document.querySelectorAll('[data-open-testimony-form]').forEach((button) => {
    button.addEventListener('click', () => testimonyDialog.showModal())
  })
  testimonyDialog.querySelectorAll('[data-close-testimony-form]').forEach((button) => {
    button.addEventListener('click', () => testimonyDialog.close())
  })
  testimonyDialog.addEventListener('click', (event) => {
    if (event.target === testimonyDialog) testimonyDialog.close()
  })
}

const flyerDialog = document.querySelector('[data-flyer-dialog]')
if (flyerDialog instanceof HTMLDialogElement) {
  const image = flyerDialog.querySelector('[data-flyer-image]')
  const caption = flyerDialog.querySelector('[data-flyer-caption]')
  document.querySelectorAll('[data-open-flyer]').forEach((button) => {
    button.addEventListener('click', () => {
      image.src = button.dataset.openFlyer
      image.alt = `Affiche de ${button.dataset.flyerTitle}`
      caption.textContent = button.dataset.flyerTitle
      flyerDialog.showModal()
    })
  })
  flyerDialog.querySelector('[data-close-flyer]')?.addEventListener('click', () => flyerDialog.close())
  flyerDialog.addEventListener('click', (event) => {
    if (event.target === flyerDialog) flyerDialog.close()
  })
  flyerDialog.addEventListener('close', () => image.removeAttribute('src'))
}

Alpine.start()
