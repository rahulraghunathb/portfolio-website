/* Builds the dust forms away from the page, one after another, so that scrolling stays smooth. */
import { form } from './shapes.js'

const load = async (address) => {
  if (!address) return null
  try {
    const answer = await fetch(address)
    return answer.ok ? await answer.arrayBuffer() : null
  } catch {
    return null
  }
}

self.onmessage = async ({ data: { names, count, brain, emblem, opening } }) => {
  const assets = { brain: await load(brain), emblem: await load(emblem), opening }
  for (const name of names) {
    try {
      const made = form(name, count, assets)
      self.postMessage(made, [made.points, made.lines])
    } catch (problem) {
      self.postMessage({ name, failed: String(problem) })
    }
  }
  self.close()
}
