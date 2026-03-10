import React from 'react'
import { Provider } from 'react-redux'
import { store } from './store'
import LogInteractionScreen from './LogInteractionScreen'
import './index.css'

function App() {
  return (
    <Provider store={store}>
      <LogInteractionScreen />
    </Provider>
  )
}

export default App
