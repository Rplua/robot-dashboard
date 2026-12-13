import Header from '../components/dashboard/Header'
import LiveVariableCard from '../components/dashboard/LiveVariableCard'
import RapidControlCard from '../components/dashboard/RapidControlCard'
import { useControllerSession } from '../hooks/useControllerSession'
import { useRapidControls } from '../hooks/useRapidControls'
import { useLiveVariable } from '../hooks/useLiveVariable'

export default function Dashboard() {
    const session = useControllerSession()
    const rapid = useRapidControls()
    const variable = useLiveVariable()

    if (session.error) {
        return <p role="alert">{session.error}</p>
    }

    return (
        <div className="min-h-screen bg-zinc-100">
            <Header
                title="Dashboard"
                identity={session.identity}
                onDisconnect={session.handleDisconnect}
            />
            <main className="mx-auto max-w-5xl px-4 py-8">
                <RapidControlCard
                    executionState={rapid.executionState}
                    task={rapid.task}
                    module={rapid.module}
                    selectedRoutine={rapid.selectedRoutine}
                    pointerError={rapid.pointerError}
                    pointerStatus={rapid.pointerStatus}
                    isSettingPointer={rapid.isSettingPointer}
                    pendingCommand={rapid.pendingCommand}
                    commandError={rapid.commandError}
                    commandStatus={rapid.commandStatus}
                    onTaskChange={rapid.setTask}
                    onModuleChange={rapid.setModule}
                    onRoutineChange={rapid.setSelectedRoutine}
                    onSetPointer={rapid.handleSetPointer}
                    onStart={rapid.handleStart}
                    onStop={rapid.handleStop}
                    onResetPointer={rapid.handleResetPointer}
                />
                <LiveVariableCard
                    title="Live variable"
                    dataUrl="T_ROB1 / CoordinationData / test_value"
                    rapidValue={variable.variableValue}
                    newValue={variable.newValue}
                    liveStatus={variable.liveStatus}
                    onValueChange={variable.setNewValue}
                    onSubmit={variable.handleWriteVariable}
                    isWriting={variable.isWriting}
                    disabled={variable.isWriting || rapid.pendingCommand !== null || rapid.isSettingPointer}
                    error={variable.variableError}
                    status={variable.variableStatus}
                />
            </main>
        </div>
    )
}
