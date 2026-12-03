import { useNatty } from '../natty'

/** A legenda da Natty, embaixo da tela. */
export function NattyFala() {
  const { estado, texto } = useNatty()
  return (
    <div className="natty" data-e={estado} role="status" aria-live="polite">
      <div className="natty-in"><div className="sub"><small>NATTY · {estado.toUpperCase()}</small><span>{texto}</span></div></div>
    </div>
  )
}
