import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { readRapidVariable, writeRapidVariable } from '../api/rapid/rapid'

export function useLiveVariable() {
    const [variableValue, setVariableValue] = useState<string | null>(null)
    const [newValue, setNewValue] = useState('')
    const [variableError, setVariableError] = useState('')
    const [variableStatus, setVariableStatus] = useState('')
    const [isWriting, setIsWriting] = useState(false)
    const [liveStatus, setLiveStatus] = useState('Connecting…')
    const handleWriteVariable = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setVariableError('')
        setVariableStatus('')
        setIsWriting(true)
        try {
            await writeRapidVariable('T_ROB1', 'CoordinationData', 'test_value', newValue)
            const result = await readRapidVariable('T_ROB1', 'CoordinationData', 'test_value')
            setVariableValue(result.value)
            setVariableStatus(`Value read back: ${result.value}`)
        } catch (error) {
            setVariableError(error instanceof Error ? error.message : 'Variable write failed')
        } finally {
            setIsWriting(false)
        }
    }

    useEffect(() => {
        if (!variableStatus) return
        const timer = setTimeout(() => setVariableStatus(''), 2000)
        return () => clearTimeout(timer)
    }, [variableStatus])

    useEffect(() => {
        let active = true
        let receivedEvent = false
        const controller = new AbortController()
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const socket = new WebSocket(`${protocol}//${window.location.host}/ws/rapid`)

        socket.onopen = () => {
            if (active) setLiveStatus('Connected')
        }
        socket.onmessage = (event) => {
            if (!active) return
            try {
                const message = JSON.parse(event.data)
                if (typeof message.value === 'string') {
                    receivedEvent = true
                    setVariableValue(message.value)
                    setLiveStatus('Receiving updates')
                } else if (typeof message.error === 'string') {
                    setVariableError(message.error)
                    setLiveStatus('Subscription error')
                }
            } catch {
                setVariableError('Invalid subscription message')
            }
        }
        socket.onerror = () => {
            if (active) {
                setLiveStatus('Connection error')
                setVariableError('Could not connect to the live variable subscription')
            }
        }
        socket.onclose = () => {
            if (active) setLiveStatus('Disconnected')
        }
        readRapidVariable('T_ROB1', 'CoordinationData', 'test_value', controller.signal)
            .then((result) => {
                if (active && !receivedEvent) setVariableValue(result.value)
            })
            .catch((error: unknown) => {
                if (active) setVariableError(error instanceof Error ? error.message : 'Variable read failed')
            })

        return () => {
            active = false
            controller.abort()
            socket.close()
        }
    }, [])

    return {
        variableValue, newValue, setNewValue, variableError, variableStatus,
        isWriting, liveStatus, handleWriteVariable,
    }
}
