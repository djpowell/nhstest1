export function getSafeReturnPath(value: unknown): string {
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
        return '/'
    }

    try {
        const destination = new URL(value, 'https://local.invalid')
        if (destination.origin !== 'https://local.invalid' || destination.pathname === '/login' || destination.pathname.startsWith('/login/')) {
            return '/'
        }

        return `${destination.pathname}${destination.search}${destination.hash}`
    } catch {
        return '/'
    }
}