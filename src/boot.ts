import './style.css'

const loader = document.querySelector<HTMLDialogElement>('#loading')!
const bar = loader.querySelector('progress')!
const label = loader.querySelector('span')!
loader.oncancel = (event) => event.preventDefault()
loader.showModal()

export function progress(done: number, message: string) {
  bar.value = done
  label.textContent = message
}

import('./main.ts').then(
  () => loader.close(),
  (error) => {
    console.error(error)
    loader.classList.remove('reveal')
    label.textContent = 'Could not start the game. Check WebGL and your connection.'
    bar.hidden = true
    loader.querySelector('button')!.hidden = false
  },
)
