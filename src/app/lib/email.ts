    import { Resend } from 'resend';

    const resend = new Resend(process.env.RESEND_API_KEY);

    export const sendPasswordResetEmail = async (email: string, token: string) => {
      const resetLink = `http://localhost:3000/reset-password/${token}`;

      await resend.emails.send({
        from: 'onboarding@resend.dev', // Resend จะใช้ address นี้สำหรับ Test
        to: email,
        subject: 'รีเซ็ตรหัสผ่านสำหรับ BReco',
        html: `<p>กรุณาคลิกลิงก์นี้เพื่อรีเซ็ตรหัสผ่านของคุณ: <a href="${resetLink}">${resetLink}</a></p><p>ลิงก์นี้จะหมดอายุใน 10 นาที</p>`,
      });
    };
    
