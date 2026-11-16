import { signInWithPopup } from "firebase/auth";
import React from "react";
import { auth, googleProvider } from "../../utils/firebase";
import api from "../../utils/axios";
import { FcGoogle } from "react-icons/fc";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";

function Home() {

  const {userData} = useSelector(state=>state.user)
  const dispatch = useDispatch()
  

  const handleLogin = async (token) => {
    try {
      const { data } = await api.post("/api/auth/login", { token });
       dispatch(setUserData(data))
    } catch (error) {
      console.log(error);
    }
  };

  const googleLogin = async () => {
    const data = await signInWithPopup(auth, googleProvider);
    const token = await data.user.getIdToken();

    console.log(token);

    await handleLogin(token);

    console.log(data);
  };

  return (
    <div className="h-screen flex bg-[#0d0f14] text-white overflow-hidden">

<SideBar/>
<ChatArea/>
<Artifact/>


      {!userData && 
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur">
        <div className="w-85 bg-[#13151c] border border-white/0.08 rounded-2xl p-7 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-[17px] font-semibold text-slate-100 tracking-tight">
              Welcome to CortexAI
            </h2>

            <p className="text-[13px] text-slate-500">
              Please login to continue using the app.
            </p>
          </div>



<button
  type="button"
  onClick={googleLogin}
  className="w-full h-12 flex items-center justify-center gap-3
  rounded-lg bg-white text-[#202124]
  border border-[#DADCE0]
  text-sm font-medium tracking-[0.01em]
  hover:bg-[#F8F9FA]
  hover:border-[#C6C6C6]
  active:bg-[#F1F3F4]
  transition-colors duration-150
  focus:outline-none focus:ring-2
  focus:ring-indigo-500/30
  cursor-pointer"
>
  <FcGoogle size={19} />
  <span>Continue with Google</span>
</button>


        </div>
      </div>
}
    </div>
  );
}

export default Home;
