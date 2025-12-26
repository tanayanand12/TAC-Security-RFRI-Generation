import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { authActions } from "../../../Store/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { saveUserData } from "../../../services/auth.service";
import { firebaseSignUpWithEmail, googleSignUp, microsoftSignUp, signUpWithFaceBook } from "../../../services/firebase.service";
import { performGetRequest } from "../../../services/sendRequet.service";
import AppleIconV2 from '../../../assets/images/LogInImgV2/AppleIconV2.svg';
import GoogleIconV2 from '../../../assets/images/LogInImgV2/GoogleIconV2.svg';
import FacebookIconV2 from '../../../assets/images/LogInImgV2/FacebookIconV2.svg';
import MicroSoftIconV2 from '../../../assets/images/LogInImgV2/MicroSoftIconV2.svg';
import PasswordIcon from '../../../assets/images/LogInImgV2/PasswordIconV2.svg';
import restorative from "../../../assets/Logo/TAC.png";

const Signup = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const API_ENDPOINT = 'user/getuserData';

    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isPasswordVisible1, setIsPasswordVisible1] = useState(false);
    const [error, setError] = useState({ error: false, text: "" });
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [tempFacebookUser, setTempFacebookUser] = useState(null);
    const [emailInput, setEmailInput] = useState("");

    const togglePasswordVisibility = () => {
        setIsPasswordVisible(!isPasswordVisible);
    };

    const togglePasswordVisibility1 = () => {
        setIsPasswordVisible1(!isPasswordVisible1);
    };

    const saveData = async (userData) => {
        try {
            const response = await saveUserData({
                "name": userData.name,
                "email": userData.email,
                "accessToken": userData.accessToken,
            });
            return response;
        } catch (error) {
            setError({
                error: true,
                text: error.message || "There was an error while saving your data.",
            });
        }
    };

    const microsoftSignUpSubmit = async () => {
        try {
            const user = await microsoftSignUp();

            if (user) {
                // Check if user already exists
                const firebaseUsersData = await performGetRequest(`${API_ENDPOINT}/${user.email}`, user.accessToken);
                if (firebaseUsersData && firebaseUsersData === 'USER_COLLECTION_NOT_FOUND') {
                    try {
                        const userDataForCreation = {
                            name: user.displayName,
                            email: user.email,
                            accessToken: user.accessToken
                        };
                        const saveDataResponse = await saveData(userDataForCreation);

                        if (!saveDataResponse) {
                            throw new Error("An error occurred during registration.");
                        }
                    } catch (error) {
                        setError({
                            error: true,
                            text: error.message || "There was an error while signing you up with Microsoft.",
                        });
                        return;
                    }
                } else {
                    setError({
                        error: true,
                        text: "You are already a registered user.",
                    });
                    return;
                }

                const userData = {
                    name: user.displayName,
                    email: user.email,
                    accessToken: user.accessToken
                };
                
                // Save to localStorage
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('token', userData.accessToken);
                dispatch(authActions.loginSuccess({ user: userData, token: userData.accessToken }));
                navigate("/modules");
            } else {
                setError({
                    error: true,
                    text: "There was an error while signing you up with Microsoft. Please try again later",
                });
            }
        } catch (error) {
            setError({
                error: true,
                text: error.message || "There was an error while signing you up with Microsoft.",
            });
        }
    };

    const googleSignUpSubmit = async () => {
        try {
            const user = await googleSignUp();

            if (user) {
                const firebaseUsersData = await performGetRequest(`${API_ENDPOINT}/${user.email}`, user.accessToken);
                if (firebaseUsersData && firebaseUsersData === 'USER_COLLECTION_NOT_FOUND') {
                    try {
                        const userDataForCreation = {
                            name: user.displayName,
                            email: user.email,
                            accessToken: user.accessToken
                        };
                        const saveDataResponse = await saveData(userDataForCreation);

                        if (!saveDataResponse) {
                            throw new Error("An error occurred during registration.");
                        }
                    } catch (error) {
                        setError({
                            error: true,
                            text: error.message || "There was an error while signing you up with Google.",
                        });
                        return;
                    }
                } else {
                    setError({
                        error: true,
                        text: "You are already a registered user.",
                    });
                    return;
                }

                const userData = {
                    name: user.displayName,
                    email: user.email,
                    accessToken: user.accessToken
                };
                
                // Save to localStorage
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('token', userData.accessToken);
                dispatch(authActions.loginSuccess({ user: userData, token: userData.accessToken }));
                navigate("/modules");
            } else {
                setError({
                    error: true,
                    text: "There was an error while signing you up with Google. Please try again later",
                });
            }
        } catch (error) {
            setError({
                error: true,
                text: error.message || "There was an error while signing you up with Google.",
            });
        }
    };

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleEmailSubmit = async (e) => {
        e.preventDefault();

        if (!emailInput) {
            setError({
                error: true,
                text: "Email is required",
            });
            return;
        }

        if (!validateEmail(emailInput)) {
            setError({
                error: true,
                text: "Please enter a valid email address",
            });
            return;
        }

        try {
            const userData = {
                name: tempFacebookUser.displayName || '',
                email: emailInput,
                accessToken: tempFacebookUser.accessToken
            };

            const saveDataResponse = await saveData(userData);

            if (saveDataResponse) {
                if (saveDataResponse === "already") {
                    setError({
                        error: true,
                        text: "You are already a registered user.",
                    });
                    return;
                }
                
                // Save to localStorage
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('token', userData.accessToken);
                dispatch(authActions.loginSuccess({ user: userData, token: userData.accessToken }));
                setShowEmailModal(false);
                navigate("/modules");
            } else {
                throw new Error("An error occurred during registration.");
            }
        } catch (error) {
            setError({
                error: true,
                text: error.message || "There was an error while completing your registration.",
            });
        }
    };

    const faceBookSignUp = async () => {
        try {
            const user = await signUpWithFaceBook();
            if (user) {
                if (!user.email) {
                    setTempFacebookUser(user);
                    setShowEmailModal(true);
                    setError({ error: false, text: "" });
                    return;
                }

                const firebaseUsersData = await performGetRequest(`${API_ENDPOINT}/${user.email}`, user.accessToken);
                if (firebaseUsersData && firebaseUsersData === 'USER_COLLECTION_NOT_FOUND') {
                    try {
                        const userDataForCreation = {
                            name: user.displayName || '',
                            email: user.email,
                            accessToken: user.accessToken
                        };
                        const saveDataResponse = await saveData(userDataForCreation);

                        if (!saveDataResponse) {
                            throw new Error("An error occurred during registration.");
                        }
                    } catch (error) {
                        setError({
                            error: true,
                            text: error.message || "There was an error while signing you up with Facebook.",
                        });
                        return;
                    }
                } else {
                    setError({
                        error: true,
                        text: "You are already a registered user.",
                    });
                    return;
                }

                const userData = {
                    name: user.displayName || '',
                    email: user.email,
                    accessToken: user.accessToken
                };
                
                // Save to localStorage
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('token', userData.accessToken);
                dispatch(authActions.loginSuccess({ user: userData, token: userData.accessToken }));
                navigate("/modules");
            }
        } catch (error) {
            if (error.code === 'auth/account-exists-with-different-credential') {
                setError({
                    error: true,
                    text: "An account with this email already exists using a different sign-in method.",
                });
            } else {
                setError({
                    error: true,
                    text: error.message || "There was an error while signing you up with Facebook.",
                });
            }
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const passwordRegex = /^(?=.*[A-Z])(?=.*[\W_]).{7,}$/;

        const users = new FormData(event.currentTarget);
        const name = users.get("name");
        const email = users.get("email");
        const pass = users.get("pass");
        const cpass = users.get("cpass");

        if (!name || !email || !pass || !cpass) {
            setError({ error: true, text: "All fields need to be filled" });
            return;
        }

        if (pass !== cpass) {
            setError({
                error: true,
                text: "Password and confirm password need to be the same",
            });
            return;
        }

        if (!passwordRegex.test(pass)) {
            setError({
                error: true,
                text: "Password must be at least 7 characters long, contain one uppercase letter and one special character",
            });
            return;
        }

        setError({ error: false, text: "" });
        try {
            const user = await firebaseSignUpWithEmail({ email, password: pass });
            if (user) {
                const userData = { 
                    name: name, 
                    email: user.email, 
                    accessToken: user.accessToken 
                };
                
                const saveDataResponse = await saveData(userData);
                if (saveDataResponse) {
                    if (saveDataResponse === "already") {
                        setError({
                            error: true,
                            text: "You are already a registered user.",
                        });
                        return;
                    }
                    
                    // Save to localStorage
                    localStorage.setItem('user', JSON.stringify(userData));
                    localStorage.setItem('token', userData.accessToken);
                    dispatch(authActions.loginSuccess({ user: userData, token: userData.accessToken }));
                    navigate("/modules");
                } else {
                    throw new Error("An error occurred during registration.");
                }
            }
        } catch (error) {
            if (error.code === "auth/email-already-in-use") {
                setError({
                    error: true,
                    text: "Email already registered. Please log in instead.",
                });
            } else {
                setError({
                    error: true,
                    text: error.message || "An error occurred during registration.",
                });
            }
        }
    };

    useEffect(() => {
        // Hydrate Redux auth state from localStorage on first load
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('token');
        if (savedUser && savedToken) {
            dispatch(authActions.loginSuccess({ user: JSON.parse(savedUser), token: savedToken }));
        }
    }, [dispatch]);

    return (
        <div className="min-h-screen flex">
            {/* Left Section */}
            <div className="hidden lg:flex lg:w-[585px] bg-gradient-to-b from-[#ccd5de] to-[#ccd5de] p-8 flex-col items-center justify-center">
                <div className="flex flex-col items-center w-full">
                    <div className="text-white relative">
                        <img src={restorative} alt="Signup" className="w-[400px] h-auto object-cover mb-6" />
                        <div className="flex justify-end items-center w-full absolute bottom-1 right-[35px]">
                            <span className="text-white mr-2">powered by</span>
                            <svg width="120" height="25" viewBox="0 0 347 55" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M21.0099 27.1881V40.1626C21.0099 41.278 20.5201 42.3371 19.6703 43.0595L13.9673 47.907C12.5475 49.1138 10.4624 49.1138 9.0426 47.907L3.33963 43.0595C2.48978 42.3371 2 41.278 2 40.1626V17.773C2 16.415 2.72434 15.1601 3.90027 14.4808L23.6052 3.0985C24.7819 2.41879 26.2319 2.41879 27.4086 3.0985L47.1134 14.4808C48.2894 15.1601 49.0137 16.415 49.0137 17.773V40.1669C49.0137 41.2798 48.5261 42.3368 47.6795 43.0592L42.0076 47.8985C40.5881 49.1096 38.4994 49.1116 37.0775 47.9031L31.3792 43.0595C30.5294 42.3371 30.0396 41.278 30.0396 40.1626V27.1881" stroke="white" strokeWidth="3.80198" strokeLinecap="round" />
                                <rect x="19.1089" y="19.5842" width="3.80198" height="3.80198" rx="1.90099" fill="white" />
                                <rect x="28.1387" y="19.5842" width="3.80198" height="3.80198" rx="1.90099" fill="white" />
                                <path d="M74.6573 15.9483V45H67.6737V15.9483H74.6573ZM103.849 15.9483V45H96.8651L86.5892 26.9225V45H79.5857V15.9483H86.5892L96.8651 34.0258V15.9483H103.849ZM121.747 15.9483V45H114.743V15.9483H121.747ZM130.486 15.9483V21.3556H106.203V15.9483H130.486ZM133.459 15.9483H144.892C147.127 15.9483 149.069 16.2809 150.718 16.946C152.368 17.6111 153.638 18.5954 154.53 19.899C155.434 21.2026 155.886 22.8122 155.886 24.7277C155.886 26.3904 155.627 27.7805 155.108 28.8979C154.589 30.0152 153.864 30.9397 152.933 31.6713C152.015 32.3896 150.945 32.9816 149.721 33.4472L147.426 34.7441H137.829L137.789 29.3368H144.892C145.783 29.3368 146.522 29.1772 147.107 28.858C147.692 28.5387 148.131 28.0864 148.424 27.5011C148.73 26.9025 148.883 26.1909 148.883 25.3662C148.883 24.5281 148.73 23.8098 148.424 23.2112C148.118 22.6126 147.666 22.1537 147.067 21.8345C146.482 21.5152 145.757 21.3556 144.892 21.3556H140.463V45H133.459V15.9483ZM149.362 45L142.937 32.1502L150.359 32.1103L156.864 44.7007V45H149.362ZM172.427 22.0539L165.344 45H157.822L168.497 15.9483H173.265L172.427 22.0539ZM178.294 45L171.19 22.0539L170.272 15.9483H175.101L185.836 45H178.294ZM178.014 34.1655V39.5728H163.109V34.1655H178.014ZM195.413 15.9483V45H188.43V15.9483H195.413ZM224.605 15.9483V45H217.621L207.345 26.9225V45H200.342V15.9483H207.345L217.621 34.0258V15.9483H224.605ZM242.503 15.9483V45H235.499V15.9483H242.503ZM251.242 15.9483V21.3556H226.959V15.9483H251.242ZM274.208 39.6127V45H258.725V39.6127H274.208ZM261.219 15.9483V45H254.215V15.9483H261.219ZM272.213 27.4812V32.6889H258.725V27.4812H272.213ZM274.268 15.9483V21.3556H258.725V15.9483H274.268ZM296.276 39.6127V45H281.591V39.6127H296.276ZM284.085 15.9483V45H277.081V15.9483H284.085ZM299.349 41.8474C299.349 40.8897 299.695 40.0915 300.387 39.453C301.078 38.8012 301.97 38.4753 303.06 38.4753C304.164 38.4753 305.056 38.8012 305.734 39.453C306.426 40.0915 306.772 40.8897 306.772 41.8474C306.772 42.8052 306.426 43.6099 305.734 44.2617C305.056 44.9002 304.164 45.2195 303.06 45.2195C301.97 45.2195 301.078 44.9002 300.387 44.2617C299.695 43.6099 299.349 42.8052 299.349 41.8474ZM323.911 22.0539L316.828 45H309.306L319.981 15.9483H324.749L323.911 22.0539ZM329.777 45L322.674 22.0539L321.756 15.9483H326.585L337.32 45H329.777ZM329.498 34.1655V39.5728H314.593V34.1655H329.498ZM346.897 15.9483V45H339.914V15.9483H346.897Z" fill="white" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Section */}
            <div className="flex-1 flex flex-col">
                <div className="flex-1 max-w-md mx-auto w-full px-6 py-12">
                    <div className="text-center my-8">
                        <h2 className="text-4xl font-bold text-blue-500 mb-2">Get Started</h2>
                        <p className="text-gray-500">Unlock the power of AI designed just for you</p>
                    </div>

                    <div className="grid grid-cols-4 gap-4 mb-8">
                        <button onClick={googleSignUpSubmit} className="p-3 border rounded-xl hover:bg-gray-50 hover:border-blue-500 transition-colors">
                            <img src={GoogleIconV2} alt="Google" className="w-12 h-12 mx-auto" />
                        </button>
                        <button className="p-3 border rounded-xl hover:bg-gray-50 hover:border-blue-500 transition-colors">
                            <img src={AppleIconV2} alt="Apple" className="w-12 h-12 mx-auto" />
                        </button>
                        <button onClick={faceBookSignUp} className="p-3 border rounded-xl hover:bg-gray-50 hover:border-blue-500 transition-colors">
                            <img src={FacebookIconV2} alt="Facebook" className="w-12 h-12 mx-auto" />
                        </button>
                        <button onClick={microsoftSignUpSubmit} className="p-3 border rounded-xl hover:bg-gray-50 hover:border-blue-500 transition-colors">
                            <img src={MicroSoftIconV2} alt="Microsoft" className="w-12 h-12 mx-auto" />
                        </button>
                    </div>

                    <div className="relative flex items-center gap-4 mb-8">
                        <div className="flex-1 border-t border-gray-200"></div>
                        <span className="text-sm text-gray-500">Or Continue With</span>
                        <div className="flex-1 border-t border-gray-200"></div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                            <input
                                type="text"
                                name="name"
                                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Enter your full name"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                            <input
                                type="email"
                                name="email"
                                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Enter your email"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                            <div className="relative">
                                <input
                                    type={isPasswordVisible ? "text" : "password"}
                                    name="pass"
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Create a strong password"
                                />
                                <button
                                    type="button"
                                    onClick={togglePasswordVisibility}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                >
                                    <img
                                        src={PasswordIcon}
                                        alt="Toggle password"
                                        className="w-6 h-6"
                                    />
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                            <div className="relative">
                                <input
                                    type={isPasswordVisible1 ? "text" : "password"}
                                    name="cpass"
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Re-enter your password"
                                />
                                <button
                                    type="button"
                                    onClick={togglePasswordVisibility1}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                >
                                    <img
                                        src={PasswordIcon}
                                        alt="Toggle password"
                                        className="w-6 h-6"
                                    />
                                </button>
                            </div>
                        </div>

                        {error.error && (
                            <div className="text-red-500 text-sm">{error.text}</div>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        >
                            Create Account
                        </button>

                        <p className="text-center text-gray-600">
                            Already have an account?{" "}
                            <Link to="/login" className="text-blue-600 hover:underline">
                                Log In
                            </Link>
                        </p>
                    </form>
                </div>

                <div className="border-t border-gray-200 py-4 px-8">
                    <div className="max-w-7xl mx-auto flex justify-between items-center text-sm">
                        <div className="text-gray-500">Powered by Intraintel.ai</div>
                        <div className="space-x-6">
                            <Link to="/privacy-policy" className="text-gray-500 hover:text-gray-700">
                                Privacy Policy
                            </Link>
                            <Link to="/terms-conditions" className="text-gray-500 hover:text-gray-700">
                                Terms & conditions
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Email Modal for Facebook signup */}
            {showEmailModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
                        <div className="flex flex-col">
                            <h2 className="text-xl lg:text-2xl font-bold text-[#0068E5] mb-4">
                                Email Required
                            </h2>
                            <p className="text-base lg:text-lg text-[#020F20] mb-4">
                                Please provide your email address to complete your Facebook registration.
                            </p>
                            <form onSubmit={handleEmailSubmit} className="space-y-4">
                                <div>
                                    <input
                                        type="email"
                                        value={emailInput}
                                        onChange={(e) => setEmailInput(e.target.value)}
                                        placeholder="Enter your email address"
                                        className="block w-full px-3 lg:px-4 py-2 lg:py-3 border border-[#0068E5] rounded-xl bg-transparent focus:outline-none"
                                    />
                                    {error.error && (
                                        <p className="text-red-500 mt-2 text-sm">
                                            {error.text}
                                        </p>
                                    )}
                                </div>
                                <div className="flex gap-4 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowEmailModal(false);
                                            setTempFacebookUser(null);
                                            setEmailInput("");
                                            setError({ error: false, text: "" });
                                        }}
                                        className="flex-1 py-2 px-4 rounded-xl border border-[#0068E5] text-[#0068E5] hover:bg-[#EEF5FD] transition-colors duration-200"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 py-2 px-4 rounded-xl bg-[#0068E5] text-white hover:bg-[#0053B7] transition-colors duration-200"
                                    >
                                        Submit
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Signup;