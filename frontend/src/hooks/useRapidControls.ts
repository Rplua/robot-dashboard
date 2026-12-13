import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { getRapidExecution, setProgramPointer, startRapid, stopRapid, resetProgramPointer } from '../api/rapid/rapid'
import type { RapidExecutionResponse } from '../api/rapid/rapid.types'

export function useRapidControls() {
    const [executionState, setExecutionState] = useState<RapidExecutionResponse['state'] | null>(null)
    const [task, setTask] = useState('')
    const [module, setModule] = useState('')
    const [pointerError, setPointerError] = useState('')
    const [pointerStatus, setPointerStatus] = useState('')
    const [isSettingPointer, setIsSettingPointer] = useState(false)
    const [selectedRoutine, setSelectedRoutine] = useState("UWU")
    const [pendingCommand, setPendingCommand] = useState<string | null>(null)
    const [commandError, setCommandError] = useState('')
    const [commandStatus, setCommandStatus] = useState('')
    const handleCommand = async (command: () => Promise<void>, label: string) => {
        setCommandError('')
        setCommandStatus('')
        setPendingCommand(label)
        try {
            await command()
            setCommandStatus(`${label} accepted by the controller`)
            const response = await getRapidExecution()
            setExecutionState(response.state)
        } catch (error) {
            setCommandError(error instanceof Error ? error.message : 'RAPID command failed')
        } finally {
            setPendingCommand(null)
        }
    }

    const handleSetPointer = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setPointerError('')
        setPointerStatus('')
        const taskName = task.trim()
        const moduleName = module.trim()
        if (!taskName || !moduleName) {
            setPointerError('Enter the task and module names')
            return
        }

        setIsSettingPointer(true)
        try {
            await setProgramPointer(taskName, {
                module: moduleName,
                routine: selectedRoutine,
            })
            setPointerStatus(`Pointer set to ${taskName}/${moduleName}/${selectedRoutine}`)
        } catch (error) {
            setPointerError(error instanceof Error ? error.message : 'Could not set program pointer')
        } finally {
            setIsSettingPointer(false)
        }
    }

    useEffect(() => {
        if (!pointerStatus) return
        const timer = setTimeout(() => setPointerStatus(''), 2000)
        return () => clearTimeout(timer)
    }, [pointerStatus])

    useEffect(() => {
        if (!commandStatus) return
        const timer = setTimeout(() => setCommandStatus(''), 2000)
        return () => clearTimeout(timer)
    }, [commandStatus])

    useEffect(() => {
        let active = true
        let timer: ReturnType<typeof setTimeout>

        async function refreshExecution() {
            try {
                const response = await getRapidExecution()
                if (active) setExecutionState(response.state)
            } catch (error) {
                if (active) {
                    setCommandError(error instanceof Error ? error.message : 'Could not refresh RAPID state')
                }
            } finally {
                if (active) timer = setTimeout(refreshExecution, 1000)
            }
        }

        void refreshExecution()
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [])

    return {
        executionState, task, setTask, module, setModule, selectedRoutine, setSelectedRoutine,
        pointerError, pointerStatus, isSettingPointer, pendingCommand, commandError, commandStatus,
        handleSetPointer,
        handleStart: () => handleCommand(startRapid, 'Start'),
        handleStop: () => handleCommand(stopRapid, 'Stop'),
        handleResetPointer: () => handleCommand(resetProgramPointer, 'PP to Main'),
    }
}
