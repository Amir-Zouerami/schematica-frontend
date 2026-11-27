import type { ProjectRole } from '@/entities/access/accessGateway';

const roles: readonly ProjectRole[] = ['owner', 'editor', 'viewer'];

export function RoleSelect(props: {
  label: string;
  value: ProjectRole;
  disabled?: boolean;
  onChange: (role: ProjectRole) => void;
}) {
  return (
    <select
      className="control control-small w-24"
      aria-label={props.label}
      disabled={props.disabled}
      value={props.value}
      onChange={(event) =>
        props.onChange(roles.find((role) => role === event.target.value) ?? props.value)
      }
    >
      {roles.map((role) => (
        <option key={role} value={role}>
          {role}
        </option>
      ))}
    </select>
  );
}
