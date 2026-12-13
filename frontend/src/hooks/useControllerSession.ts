import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { getControllerIdentity, disconnectController } from '../api/controller/controller'
import type { ControllerIdentityResponse } from '../api/controller/controller.types'

export function useControllerSession() {
    const [identity, setIdentity] = useState<ControllerIdentityResponse | null>(null)
    const [error, setError] = useState("")
    const navigate = useNavigate()

    const handleDisconnect = async () => {
        try {
            await disconnectController()
            navigate("/")
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Connection failed')
        }
    }

    useEffect(() => {
        getControllerIdentity()
            .then((identity) => setIdentity(identity))
            .catch((error: unknown) => {
                setError(
                    error instanceof Error
                        ? error.message
                        : 'Could not load controller'
                )
            })
    }, [])

    return { identity, error, handleDisconnect }
}
