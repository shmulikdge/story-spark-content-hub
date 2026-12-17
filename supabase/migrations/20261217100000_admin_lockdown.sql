-- הנרשם הראשון כבר לא הופך אוטומטית למנהל. מנהל נקבע רק דרך כניסת המנהל בשרת (admin-login) או ידנית ב-user_roles.
drop trigger if exists on_auth_user_created_bootstrap_admin on auth.users;
