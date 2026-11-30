// Plumbing hero: on wider screens, slowly cycle through photos of our own jobs
// over the hero still, and name the project that is on screen.
(function () {
  var box = document.querySelector('.plumb-hero-slides')
  if (!box) return

  var wide = window.matchMedia('(min-width: 700px)')
  var still = window.matchMedia('(prefers-reduced-motion: reduce)')
  var saveData = navigator.connection && navigator.connection.saveData
  if (!wide.matches || still.matches || saveData) return

  var slides = Array.prototype.slice.call(box.querySelectorAll('img[data-src]'))
  var credit = document.querySelector('.plumb-hero-credit')
  var label = credit && credit.querySelector('span')
  var HOLD = 6500
  var index = -1 // -1 is the hero still underneath
  var timer = null
  var visible = true

  function load(img) {
    if (img.getAttribute('src')) return Promise.resolve()
    img.src = img.dataset.src
    return img.decode ? img.decode().catch(function () {}) : Promise.resolve()
  }

  function setCredit(text) {
    if (!label) return
    if (!text) { credit.classList.remove('is-on'); return }
    credit.classList.remove('is-on')
    setTimeout(function () { label.textContent = text; credit.classList.add('is-on') }, 600)
  }

  function next() {
    var to = index + 1 >= slides.length ? -1 : index + 1
    var ready = to === -1 ? Promise.resolve() : load(slides[to])
    ready.then(function () {
      if (to !== -1) {
        var incoming = slides[to]
        incoming.classList.remove('is-moving')
        void incoming.offsetWidth // restart the drift from the beginning
        incoming.classList.add('is-moving', 'is-on')
      }
      if (index !== -1) {
        var outgoing = slides[index]
        outgoing.classList.remove('is-on')
        // keep it drifting while it fades, then park it
        setTimeout(function () {
          if (!outgoing.classList.contains('is-on')) outgoing.classList.remove('is-moving')
        }, 2000)
      }
      index = to
      setCredit(to === -1 ? '' : slides[to].dataset.credit)
      if (to + 1 < slides.length) load(slides[to + 1]) // warm the next photo
      schedule()
    })
  }

  function schedule() {
    clearTimeout(timer)
    if (visible && !document.hidden) timer = setTimeout(next, HOLD)
  }

  document.addEventListener('visibilitychange', schedule)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting
      schedule()
    }, {threshold: 0.05}).observe(box.closest('.page-hero') || box)
  }

  window.addEventListener('load', function () { load(slides[0]); schedule() })
})()
