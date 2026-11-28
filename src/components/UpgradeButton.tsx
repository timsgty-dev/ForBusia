type Props = {
  label: string;
  disabled?: boolean;
  onClick?: () => void;
};

export function UpgradeButton({ label, disabled = false, onClick }: Props) {
  return (
    <button
      className="busi-upgrade-btn home-upgrade-btn"
      type="button"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
