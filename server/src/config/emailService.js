
import nodemailer from 'nodemailer';

// Create and send email verification OTP
export const sendEmailOTP = async (email, otp) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"DevSync" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'DevSync - Email Verification OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #2563eb;">DevSync Email Verification</h2>
          <p>Hello,</p>
          <p>Use the following OTP to verify your new email address:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563eb; padding: 20px; text-align: center; background: #eff6ff; border-radius: 8px;">
            ${otp}
          </div>
          <p>This OTP expires in 5 minutes.</p>
          <p>If you did not request this change, ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb;">
          <p style="color: #64748b; font-size: 12px;">DevSync Account Security</p>
        </div>
      `,
    });

    console.log('Verification email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending failed:', error.message);
    throw new Error('Unable to send verification email.');
  }
};

// Send password reset OTP
export const sendPasswordResetOTP = async (email, otp) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"DevSync" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'DevSync - Password Reset OTP',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #2563eb;">DevSync Password Reset</h2>
          <p>Hello,</p>
          <p>We received a request to reset your DevSync account password.</p>
          <p>Use the following OTP to continue:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563eb; padding: 20px; text-align: center; background: #eff6ff; border-radius: 8px;">
            ${otp}
          </div>
          <p>This OTP expires in 5 minutes.</p>
          <p>If you did not request a password reset, ignore this email and keep your current password.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb;">
          <p style="color: #64748b; font-size: 12px;">DevSync Account Security</p>
        </div>
      `,
    });

    console.log('Password reset email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Password reset email sending failed:', error.message);
    throw new Error('Unable to send password reset email.');
  }
};
