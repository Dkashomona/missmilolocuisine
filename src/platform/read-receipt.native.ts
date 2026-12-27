// The phone app has no reader yet. The website on the same phone does.
export const canRead = () => false
export const readText = (_picture: string): Promise<string[]> => Promise.reject(new Error('No reader'))
