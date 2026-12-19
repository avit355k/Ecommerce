
import React from "react";
import { Link } from "react-router-dom";

import {
    FiX,
    FiChevronRight,
    FiArrowRight,
    FiSmartphone,
    FiHeadphones,
    FiMonitor,
    FiGrid
} from "react-icons/fi";

import { LuShirt, LuShoppingBasket } from "react-icons/lu";
import { PiArmchairBold, PiHandSoapBold } from "react-icons/pi";

const categoryIcons = {
    "fashion": LuShirt,
    "mobiles & tablets": FiSmartphone,
    "electronics": FiHeadphones,
    "kitchen & furniture": PiArmchairBold,
    "tvs & appliances": FiMonitor,
    "beauty & health": PiHandSoapBold,
    "grocery": LuShoppingBasket
};

const MobileMenu = ({ open, setOpen, categories }) => {

    return (
        <>
            {/* Background Overlay */}
            <div
                className={`mobileMenuOverlay ${open ? "active" : ""}`}
                onClick={() => setOpen(false)}
            />

            {/* Sidebar */}
            <div className={`mobileMenu ${open ? "active" : ""}`}>

                {/* Header */}
                <div className="mobileMenuHeader">

                    <div>
                        <h4>Categories</h4>
                        <div className="category-title-line">
                            <span></span>
                        </div>
                    </div>

                    <button
                        className="mobileMenuClose"
                        onClick={() => setOpen(false)}
                    >
                        <FiX />
                    </button>

                </div>

                {/* Category List */}
                <ul className="mobileCategoryList">

                    {categories.map((cat, index) => {

                        const Icon =
                            categoryIcons[cat.category.toLowerCase()] || FiGrid;

                        return (
                            <li key={cat.slug} >

                                <Link
                                    to={cat.path}
                                    onClick={() => setOpen(false)}
                                >

                                    <Icon className="categoryIcon" />

                                    <span className="categoryName">
                                        {cat.category}
                                    </span>

                                    <FiChevronRight className="categoryArrow" />

                                </Link>

                            </li>

                        );

                    })}

                </ul>

                {/* Bottom Footer */}
                <div className="mobileMenuFooter">

                    <span>Shop 50,000+ Products</span>

                    <Link to="/" onClick={() => setOpen(false)}>
                        <span className="viewOffers">
                            View All Offers
                            <FiArrowRight />
                        </span>
                    </Link>

                </div>

            </div>
        </>
    );

};

export default MobileMenu;
