import { useState } from 'react'
import './App.css'
import TechText from './component/TechText.tsx'
import AudioSimplexVisualizer from './thing.jsx'
import Blessyears from './blessmyears.jsx'

function App() {
    const [analyser, setAnalyser] = useState(null)

    return (
        <>
            <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
                <AudioSimplexVisualizer externalAnalyser={analyser} />
            </div>

            <div
                style={{
                    width: '100%',
                    height: '480px',
                    position: 'relative',
                    zIndex: 1,
                    pointerEvents: 'none'
                }}
            >
                <TechText
                    text="visualizer screw you dangit"
                    fontWeight={600}
                    fontSize={150}
                    reveal="letter"
                    dashLength={4}
                    dashGap={2}
                    specks={15}
                    intro="none"
                    introDuration={2}
                    clickKick
                    guides={false}
                    fontFamily=""
                    letterSpacing={-0.05}
                    accentColor="currentColor"
                    reach={200}
                    softness={0.7}
                    lineStyle="dashed"
                    strokeWidth={1.5}
                    speed={1}
                    bounce={0.4}
                    selection
                    labels
                    color="#ffffff"
                    align="center"
                    draggable
                    sweep
                />
            </div>

            <Blessyears onAnalyserReady={setAnalyser} />
        </>
    )
}

export default App