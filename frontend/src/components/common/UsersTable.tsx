import { useLanguage } from '../../context/LanguageContext';
import type { UserSummary } from '../../types/user';

interface UsersTableProps {
  users: UserSummary[];
  showSpecialty?: boolean;
  showHorary?: boolean;
  showStatus?: boolean;
  onActionClick: (user: UserSummary) => void;
  actionLabel?: string;
}

export function UsersTable({
  users,
  showSpecialty = false,
  showHorary = false,
  showStatus = false,
  onActionClick,
  actionLabel,
}: UsersTableProps) {
  const { t, translateDynamic } = useLanguage();

  return (
    <div className="table-responsive">
      <table className="table table-striped align-middle">
        <thead>
          <tr>
            <th>{t('picture')}</th>
            <th>{t('name')}</th>
            <th>{t('documentType')}</th>
            <th>{t('documentNumber')}</th>
            {showSpecialty && <th>{t('specialty')}</th>}
            {showHorary && <th>{t('horary')}</th>}
            {showStatus && <th>{t('activeStatusLabel')}</th>}
            <th>{t('action')}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>
                <img
                  src={user.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
                  alt={user.firstName}
                  className="img-fluid rounded-circle"
                  style={{ width: 30, height: 30, objectFit: 'cover' }}
                />
              </td>
              <td>
                {user.firstName} {user.lastName}
              </td>
              <td>
                {translateDynamic(
                  `user.documentType.${user.documentType.toLowerCase()}`,
                  user.documentType
                )}
              </td>
              <td>{user.documentNumber}</td>
              {showSpecialty && (
                <td>
                  {user.medicalSpecialty
                    ? translateDynamic(
                        `appointment.type.${user.medicalSpecialty}`,
                        user.medicalSpecialty
                      )
                    : '-'}
                </td>
              )}
              {showHorary && (
                <td>
                  {user.horaryStart && user.horaryEnd
                    ? `${user.horaryStart.slice(0, 5)} - ${user.horaryEnd.slice(0, 5)}`
                    : '-'}
                </td>
              )}
              {showStatus && (
                <td>
                  <span className={`badge ${user.userActive === false ? 'text-bg-danger' : 'text-bg-success'}`}>
                    {user.userActive === false ? t('inactiveBadge') : t('activeBadge')}
                  </span>
                </td>
              )}
              <td>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onActionClick(user)}
                >
                  {actionLabel ?? t('viewInformation')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
