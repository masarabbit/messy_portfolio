window.addEventListener('DOMContentLoaded', () => {
  const wrappers = document.querySelectorAll('.wrapper')
  const randomN = n => Math.floor(Math.random() * n)
  const randomAngle = n => Math.floor(Math.random() * (n || 360)) + 'deg'

  const indicator = document.querySelector('.indicator')
  const imgDisplay = document.querySelector('.img-display')

  imgDisplay.addEventListener('click', () => {
    if (imgDisplay.innerHTML) {
      imgDisplay.querySelector('img').classList.add('remove')
      setTimeout(() => {
        imgDisplay.innerHTML = ''
      }, 200)
    }
  })

  // TODO maybe easier to just add display capability where you just create a clone and swap with it

  const kebabToCamelCase = str => {
    return str
      .split('-')
      .map((word, i) => {
        if (i)
          return String(word).charAt(0).toUpperCase() + String(word).slice(1)
        return word
      })
      .join('')
  }

  const imgData = [
    // { h: 500, w: 500, img: 'mochimochiusagi.gif' },
    // { h: 634, w: 450, img: 'popcorn_bunny.png' },
    // { h: 1320, w: 1000, img: 'cocoala.jpg' },
    { h: 500, w: 500, img: 'smile.gif' },
    { h: 660, w: 450, img: 'rhino_banana.jpg' },
    { h: 634, w: 450, img: 'icecream.jpg' },
    { h: 500, w: 500, img: 'boxing_bunny.gif' },
    { h: 562, w: 800, img: 'pizza_squirrel.jpg' },
    { h: 1414, w: 1000, img: 'animals.jpg' },
    { h: 750, w: 500, img: 'bunny_icecream2.jpg' },
  ]

  window.addEventListener('resize', () => {
    settings.cards.forEach(card => card.setScatterPos())
  })

  // const colors = ['#6618aa', '#189baa', '#cf7e1c', '#ed559f', '#18aa63']

  const settings = {
    cards: [],
    wrapperState: 'deck',
    get lastCard() {
      return this.cards[this.cards.length - 1]
    },
    get cardsOtherThanLast() {
      return this.cards.slice(0, this.cards.length - 1)
    },
    updateCardOffsets() {
      this.cards.forEach(card => card.setOffset())
      setTimeout(() => {
        this.cards.forEach(card => card.setPrevOffset())
        this.isAnimating = false
      }, 400)
      this.isAnimating = true
    },
    shuffleFront() {
      if (this.isAnimating) return
      this.lastCard.el.setAttribute('state', 'shuffle-back')
      this.cards = [this.lastCard, ...this.cardsOtherThanLast]
      this.updateCardOffsets()
    },
    shuffleBack(card) {
      if (this.isAnimating) return
      const cardToMove = card || this.cards[0]
      cardToMove.el.setAttribute('state', 'shuffle-front')
      this.cards = [...this.cards.filter(c => c !== cardToMove), cardToMove]
      this.updateCardOffsets()
    },
    resetPointers() {
      this.pointerdown = null
      this.pointermove = null
    },
    get isDeckLocked() {
      return this.wrapperState !== 'deck'
    },
  }

  document.querySelectorAll('.arrow').forEach(b => {
    b.addEventListener('click', e => {
      settings[kebabToCamelCase(e.target.dataset.action)]()
      settings.pointerdown = null
    })
  })

  wrappers[1].addEventListener('pointerdown', e => {
    settings.pointerdown = e.pageX
    indicator.innerHTML = `pd ${settings.pointerdown} | ${settings.pointermove}`
  })

  wrappers[1].addEventListener('pointermove', e => {
    if (settings.pointerdown) settings.pointermove = e.pageX
    indicator.innerHTML = `pm ${settings.pointerdown} | ${settings.pointermove}`
  })

  wrappers[1].addEventListener('pointerleave', () => {
    settings.resetPointers()
    // settings.isSwipeLocked = false
  })

  document.querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      settings.wrapperState = b.dataset.state
      wrappers[1].setAttribute('state', settings.wrapperState)
      settings.cards.forEach(card => {
        card.el.classList.remove('selected')
        card.setOffset()
        card.clearProperties()
      })
    })
  })

  // setInterval(() => {
  //   if (settings.wrapperState === 'scatter') {
  //     settings.cards.forEach(card => card.setScatterPos())
  //   }
  // }, 10000)

  class ArtCard {
    constructor({ w, h, img }) {
      const image = `<img style="--ratio: ${w} / ${h};" src="../assets/${img}"/>`
      this.el = Object.assign(document.createElement('div'), {
        className: 'card-wrapper',
        innerHTML: `<div class="card">${image}</div>`,
      })
      wrappers[1].appendChild(this.el)
      this.card = this.el.querySelector('.card')

      const { width, height } = this.el.getBoundingClientRect()
      this.w = width
      this.h = height
      this.setPrevOffset()
      this.setOffset()
      this.setScatterPos()

      this.el.addEventListener('pointermove', e => {
        this === settings.lastCard || settings.isDeckLocked
          ? this.handleInteraction(e)
          : this.el.classList.add('tilt')
      })
      this.el.addEventListener('pointerleave', e => {
        if (!settings.isDeckLocked) {
          this.handleSwipe()
          this.clearProperties()
        }
      })
      this.el.addEventListener('click', () => {
        settings.pointerdown = null
        if (!settings.isDeckLocked && this !== settings.lastCard) {
          this.el.classList.remove('tilt')
          settings.shuffleBack(this)
        } else {
          this.el.classList.toggle('selected')
          imgDisplay.innerHTML = `<div class="card"><img style="--ratio: ${w} / ${h};" src="../assets/${img}"/></div>`
        }
      })
    }
    handleSwipe() {
      const { pointerdown: down, pointermove: move, isSwipeLocked } = settings
      if (
        !isSwipeLocked &&
        this === settings.lastCard &&
        down &&
        move &&
        Math.abs(down - move) > 100
      ) {
        down > move ? settings.shuffleBack() : settings.shuffleFront()
        settings.isSwipeLocked = true
        settings.resetPointers()
        setTimeout(() => (settings.isSwipeLocked = false), 400)
      }
    }
    get i() {
      return settings.cards.indexOf(this)
    }
    get offsetProperties() {
      const offset = (settings.cards.length - this.i - 1) * -16 + 'px'
      return { ml: offset, mt: offset, z: this.i }
    }
    setPrevOffset() {
      const { ml, mt, z } = this.offsetProperties
      this.setProperties({ 'prev-ml': ml, 'prev-mt': mt, 'prev-z': z })
      this.el.setAttribute('state', 'neutral')
    }
    setOffset() {
      this.setProperties(this.offsetProperties)
    }
    setScatterPos() {
      // TODO this should probably consider evening this out
      this.setProperties({
        'scatter-x':
          randomN(wrappers[1].clientWidth) -
          randomN(wrappers[1].clientWidth) / 2 +
          'px',
        'scatter-y':
          randomN(wrappers[1].clientHeight) -
          randomN(wrappers[1].clientHeight) / 2 +
          'px',
        'scatter-angle-x': randomAngle(60),
        'scatter-angle-y': randomAngle(60),
        'scatter-scale': 1 / (1 + randomN(2)),
      })
    }
    handleInteraction(e) {
      const { left, top } = this.el.getBoundingClientRect()
      this.tiltCard({
        x: e.pageX - left,
        y: e.pageY - top,
      })
    }
    get center() {
      return {
        x: this.w / 2,
        y: this.h / 2,
      }
    }
    tiltCard({ x, y }) {
      this.setProperties({
        x: ((y - this.center.y) / this.center.y) * -30 + 'deg',
        y: ((x - this.center.x) / this.center.x) * 30 + 'deg',
        scale: 'scale(1.2)',
        z: 999,
      })
    }
    clearProperties() {
      this.setProperties({
        x: '0deg',
        y: '0deg',
        scale: 'scale(1)',
      })
      this.el.classList.remove('tilt')
    }
    setProperties(properties) {
      Object.keys(properties).forEach(p => {
        this.el.style.setProperty(`--${p}`, properties[p])
      })
    }
  }

  settings.cards = imgData.map(data => {
    return new ArtCard(data)
  })
  settings.cards.forEach(card => card.setOffset())
})
