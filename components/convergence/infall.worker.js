/* Follows the gas away from the page, so that the opening stays smooth. */
import { shred } from './infall.js'

self.onmessage = ({ data: { stars, cloud } }) => {
  const gas = shred(stars, cloud)
  self.postMessage(gas, [gas.data.buffer])
  self.close()
}
