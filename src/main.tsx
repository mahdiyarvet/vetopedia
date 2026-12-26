import {createRoot, hydrateRoot} from 'react-dom/client'
import App from './App'
import {modernURL} from './catalog'
import {here} from './navigate'
import {prepare} from './parts'

const root=document.getElementById('root')!
const {path}=here()
if(location.hash.startsWith('#/'))location.replace(modernURL(location.hash)) // links from before pages had addresses
// If something fails to arrive, the page stays as the plain, readable HTML it already is
else if(root.dataset.path===path)prepare(path).then(()=>hydrateRoot(root,<App path={path}/>),()=>{})
else{
  root.textContent=''
  createRoot(root).render(<App path={path}/>)
}
