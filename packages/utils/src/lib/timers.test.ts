import { describe, expect, it, vi } from 'vitest'
import { Timers } from './timers'

describe('Timers', () => {
	it('tracks timers by context and disposes them correctly', () => {
		const timers = new Timers()
		const mockClearTimeout = vi.fn()
		const mockClearInterval = vi.fn()
		const mockCancelAnimationFrame = vi.fn()

		// Mock only the clear functions since those are what we need to verify
		vi.stubGlobal('setTimeout', vi.fn().mockReturnValueOnce(1).mockReturnValueOnce(2))
		vi.stubGlobal('setInterval', vi.fn().mockReturnValue(3))
		vi.stubGlobal('requestAnimationFrame', vi.fn().mockReturnValue(4))
		vi.stubGlobal('clearTimeout', mockClearTimeout)
		vi.stubGlobal('clearInterval', mockClearInterval)
		vi.stubGlobal('cancelAnimationFrame', mockCancelAnimationFrame)

		// Create timers in different contexts
		timers.setTimeout('context1', () => {}, 1000)
		timers.setTimeout('context1', () => {}, 2000)
		timers.setInterval('context1', () => {}, 500)
		timers.requestAnimationFrame('context2', () => {})

		// Dispose one context
		timers.dispose('context1')

		// Should clear timers for context1 but not context2
		expect(mockClearTimeout).toHaveBeenCalledWith(1)
		expect(mockClearTimeout).toHaveBeenCalledWith(2)
		expect(mockClearInterval).toHaveBeenCalledWith(3)
		expect(mockCancelAnimationFrame).not.toHaveBeenCalled()

		vi.unstubAllGlobals()
	})

	it('disposes all contexts with disposeAll', () => {
		const timers = new Timers()
		const mockClearTimeout = vi.fn()
		const mockClearInterval = vi.fn()

		vi.stubGlobal('setTimeout', vi.fn().mockReturnValueOnce(1).mockReturnValueOnce(2))
		vi.stubGlobal('setInterval', vi.fn().mockReturnValue(3))
		vi.stubGlobal('clearTimeout', mockClearTimeout)
		vi.stubGlobal('clearInterval', mockClearInterval)

		timers.setTimeout('context1', () => {}, 1000)
		timers.setTimeout('context2', () => {}, 2000)
		timers.setInterval('context1', () => {}, 500)

		timers.disposeAll()

		expect(mockClearTimeout).toHaveBeenCalledWith(1)
		expect(mockClearTimeout).toHaveBeenCalledWith(2)
		expect(mockClearInterval).toHaveBeenCalledWith(3)

		vi.unstubAllGlobals()
	})

	it('provides context-bound methods via forContext', () => {
		const timers = new Timers()
		const mockClearTimeout = vi.fn()

		vi.stubGlobal('setTimeout', vi.fn().mockReturnValue(1))
		vi.stubGlobal('clearTimeout', mockClearTimeout)

		const contextTimers = timers.forContext('test-context')
		contextTimers.setTimeout(() => {}, 1000)
		contextTimers.dispose()

		expect(mockClearTimeout).toHaveBeenCalledWith(1)

		vi.unstubAllGlobals()
	})

	it('forwards extra arguments to setTimeout and setInterval', () => {
		const timers = new Timers()
		const setTimeoutSpy = vi.fn().mockReturnValue(1)
		const setIntervalSpy = vi.fn().mockReturnValue(2)
		vi.stubGlobal('setTimeout', setTimeoutSpy)
		vi.stubGlobal('setInterval', setIntervalSpy)

		const handler = () => {}
		timers.setTimeout('ctx', handler, 1000, 'a', 'b')
		timers.setInterval('ctx', handler, 500, 'c', 'd')

		// args must be spread, not passed as a single array argument
		expect(setTimeoutSpy).toHaveBeenCalledWith(handler, 1000, 'a', 'b')
		expect(setIntervalSpy).toHaveBeenCalledWith(handler, 500, 'c', 'd')

		vi.unstubAllGlobals()
	})

	it('forwards extra arguments through forContext', () => {
		const timers = new Timers()
		const setTimeoutSpy = vi.fn().mockReturnValue(1)
		vi.stubGlobal('setTimeout', setTimeoutSpy)

		const handler = () => {}
		timers.forContext('ctx').setTimeout(handler, 1000, 'a', 'b')

		expect(setTimeoutSpy).toHaveBeenCalledWith(handler, 1000, 'a', 'b')

		vi.unstubAllGlobals()
	})
})
