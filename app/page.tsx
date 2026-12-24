import { Introduction, Contact } from '@/components/convergence/intro'
import { Cosmos } from '@/components/cosmos/cosmos'
import { Work, Lab, About } from '@/components/convergence/portfolio'
import { Interactions } from '@/components/convergence/interactions'

export default function Home() {
  return (
    <>
      <a className="skip" href="#work">
        Skip to my work
      </a>
      <main>
        <Introduction />
        <Cosmos />
        <Work />
        <Lab />
        <About />
      </main>
      <Contact />
      <Interactions />
    </>
  )
}
