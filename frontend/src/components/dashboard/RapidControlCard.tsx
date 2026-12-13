import type { FormEvent } from 'react'
import type { RapidExecutionResponse } from '../../api/rapid/rapid.types'

interface RapidControlCardProps {
    executionState: RapidExecutionResponse['state'] | null
    task: string
    module: string
    selectedRoutine: string
    pointerError: string
    pointerStatus: string
    isSettingPointer: boolean
    pendingCommand: string | null
    commandError: string
    commandStatus: string
    onTaskChange: (value: string) => void
    onModuleChange: (value: string) => void
    onRoutineChange: (value: string) => void
    onSetPointer: (event: FormEvent<HTMLFormElement>) => void
    onStart: () => void
    onStop: () => void
    onResetPointer: () => void
}

export default function RapidControlCard({
    executionState,
    task,
    module,
    selectedRoutine,
    pointerError,
    pointerStatus,
    isSettingPointer,
    pendingCommand,
    commandError,
    commandStatus,
    onTaskChange,
    onModuleChange,
    onRoutineChange,
    onSetPointer,
    onStart,
    onStop,
    onResetPointer
}: RapidControlCardProps) {
    return (
        <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-zinc-950">RAPID</h2>
                <p
                    role="status"
                    className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${executionState === 'running'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-zinc-100 text-zinc-700'
                        }`}
                >
                    {executionState ?? 'Loading…'}
                </p>
            </div>
            <form onSubmit={onSetPointer} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                        <label htmlFor="task" className="block text-sm font-medium text-zinc-700">Task</label>
                        <input
                            id="task"
                            name="task"
                            required
                            placeholder="e.g. T_ROB1"
                            value={task}
                            onChange={(event) => onTaskChange(event.target.value)}
                            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500"
                        />
                    </div>
                    <div>
                        <label htmlFor="module" className="block text-sm font-medium text-zinc-700">Module</label>
                        <input
                            id="module"
                            name="module"
                            required
                            placeholder="e.g. RwsPointerTest"
                            value={module}
                            onChange={(event) => onModuleChange(event.target.value)}
                            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500"
                        />
                    </div>
                    <div>
                        <label htmlFor="routine" className="block text-sm font-medium text-zinc-700">Routine</label>
                        <select
                            id="routine"
                            value={selectedRoutine}
                            onChange={(event) => onRoutineChange(event.target.value)}
                            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500"
                        >
                            <option value="UWU">UWU</option>
                            <option value="main">main</option>
                        </select>
                    </div>
                </div>
                <button
                    type="submit"
                    disabled={isSettingPointer || pendingCommand !== null}
                    className="cursor-pointer transition duration-150 active:scale-95 disabled:cursor-wait disabled:opacity-50 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 active:bg-zinc-200"
                >
                    {isSettingPointer ? 'Setting pointer…' : 'Set pointer'}
                </button>
                {pointerError && <p role="alert" className="text-sm text-zinc-700">{pointerError}</p>}
                {pointerStatus && <p role="status" className="text-sm text-zinc-700">{pointerStatus}</p>}
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="cursor-pointer transition duration-150 active:scale-95 disabled:cursor-wait disabled:opacity-50 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 rounded-lg bg-zinc-950 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 active:bg-black" onClick={onStart}
                    disabled={pendingCommand !== null || isSettingPointer}>
                    {pendingCommand === 'Start' ? 'Starting…' : 'Start / Resume'}
                </button>
                <button type="button" onClick={onStop}
                    disabled={pendingCommand !== null || isSettingPointer}
                    className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 transition duration-150 hover:bg-zinc-100 active:scale-95 active:bg-zinc-200 disabled:cursor-wait disabled:opacity-50 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500">
                    {pendingCommand === 'Stop' ? 'Stopping…' : 'Stop'}
                </button>
                <button type="button" onClick={onResetPointer}
                    disabled={pendingCommand !== null || isSettingPointer}
                    className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 transition duration-150 hover:bg-zinc-100 active:scale-95 active:bg-zinc-200 disabled:cursor-wait disabled:opacity-50 disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500">
                    {pendingCommand === 'PP to Main' ? 'Resetting…' : 'PP to Main'}
                </button>
            </div>
            {commandError && <p role="alert" className="mt-3 text-sm text-zinc-700">{commandError}</p>}
            {commandStatus && <p role="status" className="mt-3 text-sm text-zinc-700">{commandStatus}</p>}
        </section>
    )
}
