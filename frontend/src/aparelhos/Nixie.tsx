interface Props { texto: string; pequeno?: boolean }

/** Relógio de tubos nixie: um tubo por dígito, dois pontinhos no lugar do ":". */
export function Nixie({ texto, pequeno }: Props) {
  return (
    <div className={`nixie${pequeno ? ' peq' : ''}`} role="timer" aria-label={texto}>
      {texto.split('').map((c, i) =>
        c === ':' ? (
          <div className="pontos" key={i}><i /><i /></div>
        ) : (
          <div className="tubo" key={i}><b>{c}</b></div>
        ),
      )}
    </div>
  )
}
