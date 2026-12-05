"use server";
import { auth } from "@/auth";

import { db } from "@/lib/db";

export const getUserById = async (id: string) => {
    try {
        const user = await db.user.findUnique({
            where: {id},
                include:{
                    accounts:true
                }
        })
        return user;
    }catch(error) {
        console.error("Error fetching user by ID:", error);
        return null;
    }
}

export const getAccountsByUserId = async (userId: string) => {              
    try {
        const account = await db.account.findMany({
            where: { userId },
        });
        return account;
    }catch (error) {
        console.error("Error fetching accounts by user ID:", error);
        return [];
    }   
}

export const currentUser = async () => {
    try {
        const user = await auth();
        return user?.user;
    }
    catch (error) {
        console.error("Error fetching current user:", error);
        return null;
    }
}
