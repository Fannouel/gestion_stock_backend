import { Router } from "express";
import CoursesRouter from "./formation/courses.route.ts";
import { authMiddleware } from "../Middlewares/AuthMiddleware.ts";
import FormationRouter from './formation/formation.route.ts'

const formationRouter = Router()

formationRouter.use('/cours',authMiddleware,CoursesRouter)
formationRouter.use('/',FormationRouter)

export default formationRouter