// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {useState} from 'react'
import {afterEach, expect, it} from 'vitest'
import SelectAdmin from './SelectAdmin'

afterEach(cleanup)

it('shows invalid non-empty email feedback after blur and clears it when corrected', () => {
    function Form() {
        const [value, setValue] = useState({costCode: '', budgetHolderName: '', budgetHolderEmail: ''})
        return <SelectAdmin value={value} onChange={setValue}/>
    }
    render(<Form/>)
    const email = screen.getByRole('textbox', {name: /Budget Holder Email/})
    expect(screen.queryByText('Enter an email address such as name@example.com.')).not.toBeInTheDocument()
    fireEvent.change(email, {target: {value: 'invalid'}})
    expect(email).not.toHaveAttribute('aria-invalid', 'true')
    fireEvent.blur(email)
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Budget holder email must be valid.')).toBeInTheDocument()
    fireEvent.change(email, {target: {value: ' holder@example.com '}})
    expect(email).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('Budget holder email must be valid.')).not.toBeInTheDocument()
    fireEvent.change(email, {target: {value: ' '}})
    fireEvent.blur(email)
    expect(email).not.toHaveAttribute('aria-invalid', 'true')
})