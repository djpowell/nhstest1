// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {useState} from 'react'
import {afterEach, expect, it} from 'vitest'
import userEvent from '@testing-library/user-event'
import SelectAdmin from './SelectAdmin'

afterEach(cleanup)

it('limits admin detail inputs to their database field lengths', async () => {
    function Form() {
        const [value, setValue] = useState({costCode: '', budgetHolderName: '', budgetHolderEmail: ''})
        return <SelectAdmin value={value} onChange={setValue}/>
    }
    render(<Form/>)
    const costCode = screen.getByRole('textbox', {name: 'Cost Code'})
    const budgetHolderName = screen.getByRole('textbox', {name: 'Budget Holder Name'})
    const budgetHolderEmail = screen.getByRole('textbox', {name: 'Budget Holder Email'})

    expect(costCode).toHaveAttribute('maxlength', '10')
    expect(budgetHolderName).toHaveAttribute('maxlength', '100')
    expect(budgetHolderEmail).toHaveAttribute('maxlength', '100')

    const user = userEvent.setup()
    fireEvent.change(costCode, {target: {value: 'C'.repeat(9)}})
    fireEvent.change(budgetHolderName, {target: {value: 'N'.repeat(99)}})
    fireEvent.change(budgetHolderEmail, {target: {value: 'e'.repeat(99)}})
    await user.type(costCode, 'CC')
    await user.type(budgetHolderName, 'NN')
    await user.type(budgetHolderEmail, 'ee')

    expect(costCode).toHaveValue('C'.repeat(10))
    expect(budgetHolderName).toHaveValue('N'.repeat(100))
    expect(budgetHolderEmail).toHaveValue('e'.repeat(100))
})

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