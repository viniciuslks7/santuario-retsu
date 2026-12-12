import { useRainDish } from '../../store/useRainDish'
import './rain-dish.css'

export function RainDishChoice() {
  const { choice, choose } = useRainDish()
  return <div className="rain-dish-choice" data-choice={choice ?? 'open'}>
    {choice ? <p role="status">{choice === 'water'
      ? 'Uma ave se debruça sobre a água. Lia sussurra: “Bebe devagarinho. Cabe mais uma gota.”'
      : 'Dois rastros finos contornam o pires na areia. “Olha”, diz Lia. “Ele veio ver se a gente ainda estava aqui.”'}</p>
      : <><p>O pires menor está de boca para baixo, junto ao fio d’água. Lia espera com as mãos nos joelhos.</p>
        <div><button onClick={() => choose('water')}>Virar para colher água</button>
        <button onClick={() => choose('sand')}>Deixar como está</button></div></>}
  </div>
}
