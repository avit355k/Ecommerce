import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { createContext, useEffect, useState } from 'react';
import { Toaster } from "react-hot-toast";

import Dashboard from './pages/Dashboard/index';
import Header from './components/Header/index';
import Sidebar from './components/Sidebar';

import Login from './pages/Login';
import ProductDetails from "./pages/ProductDetails";
import Productupload from "./pages/Productupload";
import CategoryAdd from "./pages/CategoryAdd";
import CategoryList from "./pages/CategoryList";
import ProductList from "./pages/ProductList/ProductList";
import VarientAdd from "./pages/ProductVarientAdd/VarientAdd";
import VarientList from './pages/ProductVarientList/VarientList';
import OrderList from "./pages/OrderList";
import BannerAdd from "./pages/BannerAdd";
import BannerList from "./pages/BannerList";
import ProtectedRoute from "./utils/ProtectedRoute";

const Mycontext = createContext();

function App() {

    const [isToggleSidebar, setIsToggleSidebar] = useState(true);
    const [isLogin, setisLogin] = useState(false);
    const [isHideSidebarHeader, setisHideSidebarHeader] = useState(false);

    const values = {
        isToggleSidebar,
        setIsToggleSidebar,
        isLogin,
        setisLogin,
        isHideSidebarHeader,
        setisHideSidebarHeader
    };
    useEffect(() => {
        const token = sessionStorage.getItem("token");
        if (token) {
            setisLogin(true);
        } else {
            setisLogin(false);
        }
    }, []);

    useEffect(() => {
        console.log(isToggleSidebar);
    }, [isToggleSidebar]);

    return (
        <BrowserRouter>
            <Toaster
                position="top-right"
                reverseOrder={false}
            />


            <Mycontext.Provider value={values}>
                {
                    isHideSidebarHeader !== true &&
                    <Header />
                }
                <div className='main d-flex'>
                    {
                        isHideSidebarHeader !== true &&
                        <div className={`sidebarWrapper ${!isToggleSidebar ? 'toggle' : ''}`}>
                            <Sidebar />
                        </div>

                    }
                    <div
                        className={`content ${isHideSidebarHeader === true && 'full'} ${!isToggleSidebar ? 'toggle' : ''}`}>
                        <Routes>
                            <Route path="/login" exact={true} element={<Login />} />

                            <Route element={<ProtectedRoute />}>
                                <Route path="/" exact={true} element={<Dashboard />} />
                                <Route path="/category/list" exact={true} element={<CategoryList />} />
                                <Route path="/category/add" exact={true} element={<CategoryAdd />} />
                                <Route path="/product/list" exact={true} element={<ProductList />} />
                                <Route path="/product/details" exact={true} element={<ProductDetails />} />
                                <Route path="/product/upload" exact={true} element={<Productupload />} />
                                <Route path="/product/varient/:productId/add" exact={true} element={<VarientAdd />} />
                                <Route path="/product/varient/list" exact={true} element={<VarientList />} />
                                <Route path="/Orderlist" exact={true} element={<OrderList />} />
                                <Route path="/banner/add" exact={true} element={<BannerAdd />} />
                                <Route path="/banner/list" exact={true} element={<BannerList />} />

                            </Route>
                        </Routes>
                    </div>
                </div>
            </Mycontext.Provider>
        </BrowserRouter>
    );
}

export default App;
export { Mycontext };
