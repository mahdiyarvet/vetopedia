import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
// One stylesheet: a prepared page must look right before its script arrives
export default defineConfig({plugins:[react()],build:{cssCodeSplit:false},ssr:{noExternal:true}})
