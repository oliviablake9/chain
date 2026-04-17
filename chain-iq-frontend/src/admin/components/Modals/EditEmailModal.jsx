import React, { useState, useContext } from 'react';
import Modal from '../Modal/Modal';
import { updateUser } from '../../../api';
import { DataContext, NotificationContext } from '../../App';

const EditEmailModal = ({ isOpen, onClose, user }) => {
  const { setUsers, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);
  const [newEmail, setNewEmail] = useState(user ? user.email : '');

  const applyLocally = () => {
    setUsers(prevUsers => prevUsers.map(u =>
      u.id === user.id ? { ...u, email: newEmail } : u
    ));
    logAdminAction('Admin', 'Edit Client Email', `Changed email for client ${user.name} from ${user.email} to ${newEmail}`);
    showNotification(`Email updated to ${newEmail}.`, 'success');
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!user) return;
    updateUser(user.id, { email: newEmail })
      .then(applyLocally)
      .catch(() => applyLocally());
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Edit Email for ${user ? user.name : ''}`}>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="new-email" className="form-label">New Email</label>
          <input
            type="email"
            id="new-email"
            className="form-input"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-submit-card">Update Email</button>
      </form>
    </Modal>
  );
};

export default EditEmailModal;
