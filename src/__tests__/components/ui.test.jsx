import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InputField from '../../components/ui/InputField';
import Tabs from '../../components/ui/Tabs';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import Dropdown from '../../components/ui/Dropdown';

describe('<InputField />', () => {
  it('connects the label to the input', () => {
    render(<InputField label="Email" />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('shows an error with role=alert and wires up aria attributes', () => {
    render(<InputField label="Email" error="Enter a valid email address" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(input).toHaveAccessibleDescription('Enter a valid email address');
  });

  it('hides the hint while an error is showing', () => {
    const { rerender } = render(<InputField label="Name" hint="3–20 characters" />);
    expect(screen.getByText('3–20 characters')).toBeInTheDocument();
    rerender(<InputField label="Name" hint="3–20 characters" error="Too short" />);
    expect(screen.queryByText('3–20 characters')).not.toBeInTheDocument();
  });

  it('password fields can be revealed and hidden', async () => {
    const user = userEvent.setup();
    render(<InputField label="Password" type="password" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('calls onChange as the user types', async () => {
    const onChange = jest.fn();
    render(<InputField label="Name" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('Name'), 'abc');
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});

describe('<Tabs />', () => {
  const tabs = [
    { id: 'a', label: 'Chart', content: <p>chart panel</p> },
    { id: 'b', label: 'Table', content: <p>table panel</p> },
    { id: 'c', label: 'Notes', content: <p>notes panel</p> },
  ];

  it('renders the first tab by default and only its panel', () => {
    render(<Tabs tabs={tabs} />);
    expect(screen.getByRole('tab', { name: 'Chart' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('chart panel')).toBeInTheDocument();
    expect(screen.queryByText('table panel')).not.toBeInTheDocument();
  });

  it('switches panels on click', async () => {
    render(<Tabs tabs={tabs} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Table' }));
    expect(screen.getByText('table panel')).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Table');
  });

  it('supports arrow keys, Home and End with wrap-around', async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={tabs} />);
    screen.getByRole('tab', { name: 'Chart' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Table' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveFocus();
    await user.keyboard('{ArrowRight}'); // wraps
    expect(screen.getByRole('tab', { name: 'Chart' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}'); // wraps back
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveFocus();
  });

  it('only the active tab is in the tab order (roving tabindex)', () => {
    render(<Tabs tabs={tabs} />);
    expect(screen.getByRole('tab', { name: 'Chart' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Table' })).toHaveAttribute('tabindex', '-1');
  });
});

describe('<Modal />', () => {
  it('renders nothing while closed', () => {
    render(<Modal open={false} onClose={() => {}} title="Hi">body</Modal>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is an accessible dialog labelled by its title', () => {
    render(<Modal open onClose={() => {}} title="Delete routine?">body</Modal>);
    expect(screen.getByRole('dialog', { name: 'Delete routine?' })).toHaveAttribute('aria-modal', 'true');
  });

  it('closes on Escape, on the ✕ button and on backdrop click — but not on dialog click', async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();
    render(<Modal open onClose={onClose} title="T"><button>inside</button></Modal>);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    await user.click(screen.getByText('inside'));
    expect(onClose).toHaveBeenCalledTimes(2);

    await user.click(document.querySelector('.modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('traps focus: Tab from the last element wraps to the first', async () => {
    const user = userEvent.setup();
    render(
      <Modal open onClose={() => {}} title="T">
        <button>one</button>
        <button>two</button>
      </Modal>,
    );
    const close = screen.getByRole('button', { name: 'Close dialog' });
    expect(close).toHaveFocus(); // first focusable
    screen.getByText('two').focus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByText('two')).toHaveFocus();
  });

  it('locks page scroll while open and restores it, and returns focus to the opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { rerender } = render(<Modal open onClose={() => {}} title="T">x</Modal>);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<Modal open={false} onClose={() => {}} title="T">x</Modal>);
    expect(document.body.style.overflow).toBe('');
    expect(opener).toHaveFocus();
    opener.remove();
  });
});

describe('<Pagination />', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('marks the current page and disables Prev on page 1', () => {
    render(<Pagination page={1} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /Prev/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Next/ })).toBeEnabled();
  });

  it('calls onPageChange with the right page number', async () => {
    const onPageChange = jest.fn();
    const user = userEvent.setup();
    render(<Pagination page={3} totalPages={5} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: /Prev/ }));
    await user.click(screen.getByRole('button', { name: /Next/ }));
    expect(onPageChange.mock.calls.map((c) => c[0])).toEqual([5, 2, 4]);
  });

  it('collapses long ranges with ellipses and disables Next on the last page', () => {
    render(<Pagination page={20} totalPages={20} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: '10' })).not.toBeInTheDocument();
    expect(screen.getByText('…')).toBeInTheDocument();
  });
});

describe('<Dropdown />', () => {
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];

  it('opens a listbox, selects an option and reports the value', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(<Dropdown label="Letter" options={options} value="a" onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: /Letter/ }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Beta' }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('is keyboard operable: arrows move, Enter selects, Escape closes', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(<Dropdown label="Letter" options={options} value="a" onChange={onChange} />);
    screen.getByRole('button', { name: /Letter/ }).focus();
    await user.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('b');

    await user.keyboard('{Enter}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes when the user clicks outside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dropdown label="Letter" options={options} value="a" onChange={() => {}} />
        <p>outside</p>
      </>,
    );
    await user.click(screen.getByRole('button', { name: /Letter/ }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.click(screen.getByText('outside'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
