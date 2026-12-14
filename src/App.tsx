import { getAdventure } from './content'
import { useRoute, href } from './ui/router'
import { useSettings } from './ui/hooks'
import { Library } from './ui/Library'
import { Prep } from './ui/Prep'
import { Play } from './ui/Play'

function NotFound() {
  return (
    <div className="page">
      <p className="empty">
        Cette aventure est introuvable. <a href={href({ name: 'library' })}>Retour à la bibliothèque</a>
      </p>
    </div>
  )
}

export default function App() {
  const route = useRoute()
  const [settings, setSettings] = useSettings()
  if (route.name === 'library') return <Library />
  const adv = getAdventure(route.id)
  if (!adv) return <NotFound />
  if (route.name === 'prep') return <Prep key={adv.id} adv={adv} />
  return <Play key={adv.id} adv={adv} settings={settings} setSettings={setSettings} />
}
