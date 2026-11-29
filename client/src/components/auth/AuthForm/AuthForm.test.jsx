import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthForm from './AuthForm';

describe('AuthForm', () => {
  test('shows field errors without submitting', async () => {
    const onSubmit = jest.fn();
    render(<AuthForm mode="signup" onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText('Enter at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits sign-up details with the chosen colour', async () => {
    const onSubmit = jest.fn().mockResolvedValue();
    render(<AuthForm mode="signup" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/display name/i), 'Suprakash');
    await userEvent.type(screen.getByLabelText(/^email/i), 'me@relay.dev');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'green' }));
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Suprakash', email: 'me@relay.dev', password: 'Password123', color: 'green' });
  });

  test('shows server errors and fills the demo account', async () => {
    const err = Object.assign(new Error('Email or password is incorrect'), { details: {} });
    const onSubmit = jest.fn().mockRejectedValue(err);
    render(<AuthForm mode="login" onSubmit={onSubmit} demo={{ email: 'priya@relay.dev', password: 'Demo@2026' }} />);

    await userEvent.click(screen.getByRole('button', { name: /use it/i }));
    expect(screen.getByLabelText(/^email/i)).toHaveValue('priya@relay.dev');

    await userEvent.click(screen.getByRole('button', { name: /log in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });
});
