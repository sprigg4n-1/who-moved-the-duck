import { type Place, PLACES } from '@duck/shared'
import { createContext, useContext } from 'react'

/** Місце, яке малює ця кімната. Його задає RoomCanvas. */
export const PlaceContext = createContext<Place>(PLACES.apartment)

export const usePlace = () => useContext(PlaceContext)
