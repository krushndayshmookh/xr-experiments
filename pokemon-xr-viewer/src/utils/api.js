import axios from 'axios'

const API_BASE_URL = 'https://pokeapi.co/api/v2'

export const fetchAllPokemon = async (limit = 151) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/pokemon?limit=${limit}`)
    return response.data.results
  } catch (error) {
    console.error('Error fetching all Pokemon:', error)
    throw error
  }
}

export const fetchPokemonDetails = async (url) => {
  try {
    const response = await axios.get(url)
    return response.data
  } catch (error) {
    console.error('Error fetching Pokemon details:', error)
    throw error
  }
}

export const fetchPokemonById = async (id) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/pokemon/${id}`)
    return response.data
  } catch (error) {
    console.error(`Error fetching Pokemon with ID ${id}:`, error)
    throw error
  }
}

export const fetchPokemonByName = async (name) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/pokemon/${name.toLowerCase()}`)
    return response.data
  } catch (error) {
    console.error(`Error fetching Pokemon with name ${name}:`, error)
    throw error
  }
} 