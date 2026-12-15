/**
 * ============================================================================
 * Alumni Tracker — API User Controller (ApiUserController)
 * ============================================================================
 * Architectural Layer: CONTROLLER (REST API Handlers / Database Integrated)
 * Author: Mehmet Raşid Ünlüel (Istanbul University - YBS)
 * ============================================================================
 */

const User = require('../models/User');
const { issueSessionCookie, clearSessionCookie } = require('../middleware/authSession');
const { getNavigationByRole } = require('../middleware/authMiddleware');
const mailService = require('../services/mailService');
const verificationService = require('../services/verificationService');

/**
 * Phone numbers are private: only staff and the owner may see them.
 */
function hidePhone(user, viewer) {
  const isStaff = viewer && ['admin', 'coordinator'].includes(viewer.userRole);
  const isOwner = viewer && viewer.id === user.userId;
  return isStaff || isOwner ? user : { ...user, phone: null };
}

class ApiUserController {
  /**
   * [GET /api/users]
   * Retrieve all alumni records with optional query filtering.
   * Query params supported: ?query=, ?department=, ?graduationYear=, ?skill=
   */
  async getAll(req, res) {
    try {
      const users = await User.findAll(req.query);
      return res.status(200).json({
        success: true,
        count: users.length,
        data: users.map((u) => hidePhone(u, req.authUser))
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Internal server error while fetching users'
      });
    }
  }

  /**
   * [GET /api/users/:id]
   * Retrieve a single user by primary ID (UUID or student ID).
   */
  async getById(req, res) {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          error: `User with ID ${req.params.id} not found`
        });
      }

      return res.status(200).json({
        success: true,
        data: hidePhone(user, req.authUser)
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Internal server error while fetching user'
      });
    }
  }

  /**
   * [POST /api/users/register/send-code]
   * Issue a 6-digit OTP and dispatch it via Mailtrap API prior to registration.
   */
  async sendRegistrationCode(req, res) {
    try {
      const body = req.body || {};
      const email = body.email ? String(body.email).trim().toLowerCase() : '';
      const name = body.name ? String(body.name).trim() : '';
      const requestedRole = (body.userRole || body.user_role || 'alumni').toString().trim().toLowerCase();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Lütfen geçerli bir e-posta adresi giriniz.'
        });
      }

      if (requestedRole === 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Self-registration as admin is forbidden by platform RBAC policy'
        });
      }

      const existing = await User.findByEmail(email);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'Bu e-posta adresi zaten sistemde kayıtlı.'
        });
      }

      const issued = await verificationService.issueCode(email);
      const mailResult = await mailService.sendVerificationCodeEmail(email, issued.code, name);

      return res.status(200).json({
        success: true,
        message: mailResult && mailResult.sent
          ? '6 haneli doğrulama kodu Mailtrap üzerinden e-posta adresinize gönderildi.'
          : 'Doğrulama kodu oluşturuldu ancak Mailtrap API yapılandırılmadığı için gönderilemedi.',
        expiresInSeconds: issued.expiresInSeconds,
        mail: {
          provider: mailResult?.provider || 'mailtrap',
          mode: mailResult?.mode || 'live',
          sent: Boolean(mailResult?.sent)
        }
      });
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        success: false,
        error: err.message || 'Doğrulama kodu gönderilirken bir hata oluştu.'
      });
    }
  }

  /**
   * [POST /api/users/register]
   * Public self-registration endpoint enforcing email OTP verification, password presence, and RBAC boundaries.
   */
  async register(req, res) {
    try {
      const body = req.body || {};
      if (!body.email || !String(body.email).trim()) {
        return res.status(400).json({
          success: false,
          error: 'E-posta adresi zorunludur.'
        });
      }
      if (!body.password || String(body.password).length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Password is required and must be at least 6 characters long'
        });
      }

      const requestedRole = (body.userRole || body.user_role || 'alumni').toString().trim().toLowerCase();
      if (requestedRole === 'admin') {
        return res.status(403).json({
          success: false,
          error: 'Self-registration as admin is forbidden by platform RBAC policy'
        });
      }

      const verificationCode = body.verificationCode || body.verification_code || body.otp;
      if (!verificationCode) {
        return res.status(400).json({
          success: false,
          error: 'E-posta doğrulama kodu zorunludur. Önce doğrulama kodu isteyiniz.'
        });
      }

      const check = await verificationService.verifyAndConsume(body.email, verificationCode);
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          error: check.reason
        });
      }

      const skillsArray = typeof body.skills === 'string'
        ? body.skills.split(',').map(s => s.trim()).filter(Boolean)
        : (Array.isArray(body.skills) ? body.skills : []);

      const newUser = await User.create({
        ...body,
        userRole: requestedRole,
        skills: skillsArray
      });

      const token = issueSessionCookie(res, newUser);

      // Dispatch non-blocking welcome email via Mailtrap API
      mailService.sendWelcomeEmail(newUser).catch((mailErr) => {
        console.error('[ApiUserController.register] Mailtrap notification failed:', mailErr.message);
      });

      return res.status(201).json({
        success: true,
        message: 'Registration completed successfully',
        token,
        data: newUser
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.message
      });
    }
  }

  /**
   * [POST /api/users/forgot-password]
   * Public endpoint allowing any registered user to request a 6-digit password reset code via Mailtrap.
   */
  async forgotPassword(req, res) {
    try {
      const email = req.body && req.body.email ? String(req.body.email).trim().toLowerCase() : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          error: 'Lütfen geçerli bir e-posta adresi giriniz.'
        });
      }

      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'Bu e-posta adresine kayıtlı bir kullanıcı bulunamadı.'
        });
      }

      const issued = await verificationService.issueCode(email, 'password_reset');
      const mailResult = await mailService.sendPasswordResetEmail(user.email, issued.code, user.name);

      return res.status(200).json({
        success: true,
        message: mailResult && mailResult.sent
          ? '6 haneli şifre yenileme kodu Mailtrap üzerinden e-posta adresinize gönderildi.'
          : 'Şifre yenileme kodu oluşturuldu ancak Mailtrap API yapılandırılmadığı için gönderilemedi.',
        expiresInSeconds: issued.expiresInSeconds,
        mail: {
          provider: mailResult?.provider || 'mailtrap',
          mode: mailResult?.mode || 'live',
          sent: Boolean(mailResult?.sent)
        }
      });
    } catch (err) {
      return res.status(err.statusCode || 502).json({
        success: false,
        error: err.message || 'Şifre yenileme e-postası gönderilirken bir hata oluştu.'
      });
    }
  }

  /**
   * [POST /api/users/reset-password]
   * Public endpoint verifying 6-digit reset OTP and updating user password via pgcrypto.
   */
  async resetPassword(req, res) {
    try {
      const body = req.body || {};
      const email = body.email ? String(body.email).trim().toLowerCase() : '';
      const verificationCode = body.verificationCode || body.verification_code || body.code || body.otp;
      const newPassword = body.newPassword || body.new_password || body.password;

      if (!email || !verificationCode || !newPassword) {
        return res.status(400).json({
          success: false,
          error: 'E-posta, 6 haneli doğrulama kodu ve yeni şifre alanları zorunludur.'
        });
      }

      if (String(newPassword).length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Yeni şifre en az 6 karakter uzunluğunda olmalıdır.'
        });
      }

      const check = await verificationService.verifyAndConsume(email, verificationCode, 'password_reset');
      if (!check.valid) {
        return res.status(400).json({
          success: false,
          error: check.reason
        });
      }

      const updated = await User.updatePasswordByEmail(email, newPassword);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: 'Kullanıcı hesabı bulunamadı.'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Şifreniz başarıyla yenilendi. Yeni şifrenizle giriş yapabilirsiniz.'
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'Şifre güncellenirken bir hata oluştu.'
      });
    }
  }

  /**
   * [POST /api/users/login]
   * Authenticate user credentials and issue signed HttpOnly session cookie.
   */
  async login(req, res) {
    try {
      const { email, password, remember } = req.body || {};
      if (!email || !String(email).trim() || !password) {
        return res.status(400).json({
          success: false,
          error: 'Both email and password are required'
        });
      }

      const user = await User.verifyCredentials(email, password);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email address or password'
        });
      }

      const token = issueSessionCookie(res, user, Boolean(remember));

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        token,
        data: user
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Internal server error during login'
      });
    }
  }

  /**
   * [POST /api/users/logout]
   * Clear active authentication session cookie.
   */
  async logout(req, res) {
    clearSessionCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  }

  /**
   * [GET /api/users/me]
   * Return currently authenticated session user or 401 when signed out.
   */
  async me(req, res) {
    try {
      if (!req.authUser || !req.authUser.id) {
        return res.status(401).json({
          success: false,
          authenticated: false,
          error: 'Not authenticated'
        });
      }

      const freshUser = await User.findById(req.authUser.id);
      if (!freshUser) {
        clearSessionCookie(res);
        return res.status(401).json({
          success: false,
          authenticated: false,
          error: 'Session account no longer exists'
        });
      }

      return res.status(200).json({
        success: true,
        authenticated: true,
        data: freshUser,
        navigation: getNavigationByRole(freshUser)
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Failed to inspect session'
      });
    }
  }

  /**
   * [GET /api/users/navigation]
   * Return role-specific navigation links for guest, alumni, coordinator, or admin.
   */
  async navigation(req, res) {
    try {
      if (!req.authUser || !req.authUser.id) {
        return res.status(200).json({
          success: true,
          authenticated: false,
          role: 'guest',
          items: getNavigationByRole(null),
          user: null
        });
      }

      const freshUser = await User.findById(req.authUser.id);
      if (!freshUser) {
        clearSessionCookie(res);
        return res.status(200).json({
          success: true,
          authenticated: false,
          role: 'guest',
          items: getNavigationByRole(null),
          user: null
        });
      }

      return res.status(200).json({
        success: true,
        authenticated: true,
        role: freshUser.userRole || 'alumni',
        items: getNavigationByRole(freshUser),
        user: freshUser
      });
    } catch (err) {
      return res.status(200).json({
        success: true,
        authenticated: false,
        role: 'guest',
        items: getNavigationByRole(null),
        user: null
      });
    }
  }

  /**
   * [POST /api/users]
   * Create a new alumni record in PostgreSQL.
   */
  async create(req, res) {
    try {
      const newUser = await User.create(req.body);
      return res.status(201).json({
        success: true,
        message: 'Alumni record created successfully',
        data: newUser
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.message
      });
    }
  }

  /**
   * [PUT /api/users/:id]
   * Fully update an existing user (all required fields must be supplied).
   */
  async update(req, res) {
    try {
      const updatedUser = await User.update(req.params.id, req.body, false);
      return res.status(200).json({
        success: true,
        message: 'Alumni record fully updated successfully',
        data: updatedUser
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.message
      });
    }
  }

  /**
   * [PATCH /api/users/:id]
   * Partially update selective fields of an existing user.
   */
  async patch(req, res) {
    try {
      const updatedUser = await User.update(req.params.id, req.body, true);
      return res.status(200).json({
        success: true,
        message: 'Alumni record partially updated successfully',
        data: updatedUser
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.message
      });
    }
  }

  /**
   * [DELETE /api/users/:id]
   * Remove an alumni record by primary ID.
   */
  async delete(req, res) {
    try {
      const deletedUser = await User.delete(req.params.id);
      return res.status(200).json({
        success: true,
        message: `${deletedUser.name} successfully deleted`,
        data: deletedUser
      });
    } catch (err) {
      return res.status(err.statusCode || 404).json({
        success: false,
        error: err.message
      });
    }
  }
}

// Export singleton instance
module.exports = new ApiUserController();
