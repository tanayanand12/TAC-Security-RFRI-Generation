import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Common/Button.jsx';
import Logo from '../../assets/images/HeaderImgV2/logoIconV2.svg';
import ForgetPasswordViaEmailImg from '../../assets/images/ForgetPasswordViaEmail.png';
import { firebaseResetPasswordWithEmail } from '../../services/firebase.service';

const ForgetPasswordViaEmail = () => {
	const [email, setEmail] = useState('');
	const [isEmailValid, setIsEmailValid] = useState(false);
	const validateEmail = (email) => {
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return emailRegex.test(email);
	};
	const handleEmailChange = (e) => {
		const emailValue = e.target.value;
		setEmail(emailValue);
		setIsEmailValid(validateEmail(emailValue));
	};
	const handleResetPassword = async (e) => {
		e.preventDefault();
		if (isEmailValid) {
			try {
				await firebaseResetPasswordWithEmail(email);
				alert('Password reset link sent to your email.');
			} catch (error) {
				alert('Error sending reset email. Please try again.');
			}
		} else {
			alert('Please enter a valid email address.');
		}
	};
	return (
		<>
			<div className="flex justify-center pt-5 lg:pt-10 px-[30px]">
				<div className="max-w-[1560px] w-full">
					<Link to="/">
						<img className="w-[150px] lg:w-auto" src={Logo} alt="" />
					</Link>
					<div className="flex flex-wrap md:flex-nowrap justify-center md:justify-between items-center gap-5 mt-20 lg:mt-[150px] lg:ml-[85px]">
						<div className="max-w-[500px] md:max-w-[600px] w-full order-2 md:order-1">
							<h6 className="text-2xl lg:text-[40px] lg:leading-[50px] font-extrabold text-[#0068E5] text-center ">
								Reset Password
							</h6>
							<p className="text-lg lg:text-2xl text-[#020F20] text-center">
								Please enter your registered email,
							</p>
							<p className="text-lg lg:text-2xl text-[#020F20] text-center">
								We will send a link to reset your password.
							</p>
							<label htmlFor="email" className="block text-lg lg:text-[22px] lg:leading-[32px] text-[#0068E5] mt-4 lg:mt-10">
								Email
								<input
									type="email"
									id="email"
									name="email"
									value={email}
									onChange={handleEmailChange}
									placeholder="Enter your registered email"
									className="block text-base lg:text-[18px] lg:leading-[26px] w-full px-3 lg:px-[18px] py-2 lg:py-3 mt-1 lg:mt-[10px] border border-[#0068E5] rounded-xl bg-transparent focus:outline-none"
								/>
							</label>
							<div className="flex justify-center mt-5 lg:mt-10">
								<Button onClick={handleResetPassword} disabled={!isEmailValid}>
									Get Link
								</Button>
							</div>
						</div>
						<div className="max-w-[400px] md:max-w-[617px] w-full order-1 md:order-2">
							<img src={ForgetPasswordViaEmailImg} alt="" />
						</div>
					</div>
				</div>
			</div>
			<div className="flex justify-center px-[30px] mt-10 sm:mt-20 lg:mt-[163px]">
				<div className="flex justify-center border-t border-[#BBBBBB] w-full">
					<div className="flex flex-wrap justify-between gap-5 py-[10px]  w-full max-w-[1560px]">
						<p className="text-base lg:text-xl text-[#020F20]">
							© 2024 IntraIntel.ai. All Rights Reserved
						</p>
						<div className="flex gap-8">
							<Link to="/privacypolicy" className="text-base lg:text-lg text-[#020F20]">
								Privacy Policy
							</Link>
							<Link to="/termsconditions" className="text-base lg:text-lg text-[#020F20]">
								Terms & conditions
							</Link>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}

export default ForgetPasswordViaEmail;
