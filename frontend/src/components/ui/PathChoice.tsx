import { PATH_STORIES, type PathId } from '../../data/pathStories'
import { usePathChoices } from '../../store/usePathChoices'
import './rain-dish.css'

export function PathChoice({ path }: { path: PathId }) {
  const answer = usePathChoices(s => s.choices[path])
  const choose = usePathChoices(s => s.choose)
  const story = PATH_STORIES[path]
  const state = answer === undefined ? 'open' : path === 'saucer' ? ['water', 'sand'][answer] : String(answer)
  return <div className="rain-dish-choice" data-path={path} data-choice={state}>
    {answer !== undefined ? <p role="status">{story.outcomes[answer]}</p> : <>
      <p>{story.prompt}</p>
      <div>{([0, 1] as const).map(i => <button key={i} onClick={() => choose(path, i)}>{story.options[i]}</button>)}</div>
    </>}
  </div>
}
